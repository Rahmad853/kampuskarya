import { z } from "zod";
import { DP_MAX, DP_MIN, PRICE_MAX, PRICE_MIN, REVISION_MAX } from "./constants";
import { isSafeAttachmentUrl, isSafeHttpsUrl } from "./utils";

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; fieldErrors: Record<string, string> };

export function validate<T>(schema: z.ZodType<T>, input: unknown): ValidationResult<T> {
  const parsed = schema.safeParse(input);
  if (parsed.success) return { ok: true, data: parsed.data };
  const fieldErrors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return {
    ok: false,
    message: parsed.error.issues[0]?.message ?? "Periksa kembali data formulir Anda.",
    fieldErrors,
  };
}

export const attachmentSchema = z.object({
  id: z.string().trim().max(128).optional(),
  name: z.string().trim().min(1, "Nama file wajib diisi.").max(255),
  url: z
    .string()
    .trim()
    .min(1, "URL file tidak valid.")
    .max(2048, "URL file terlalu panjang.")
    .refine(
      (u) => isSafeAttachmentUrl(u),
      "URL lampiran tidak diizinkan. Hanya tautan https:// atau path internal aman yang diperbolehkan.",
    ),
  contentType: z.string().optional(),
  size: z.number().optional(),
  visibility: z.enum(["public", "private"]).optional(),
});

export const registerSchema = z
  .object({
    displayName: z.string().trim().min(3, "Nama minimal 3 karakter.").max(80, "Nama maksimal 80 karakter."),
    email: z.string().trim().email("Format email tidak valid."),
    role: z.enum(["umkm", "student"], {
      message: "Pilih peran UMKM atau Mahasiswa.",
    }),
    password: z.string().min(8, "Kata sandi minimal 8 karakter.").max(100, "Kata sandi terlalu panjang."),
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi."),
    acceptedTerms: z.literal(true, {
      message: "Anda wajib menyetujui Syarat & Ketentuan serta Kebijakan Privasi.",
    }),
    // Field profil nasional opsional di level schema dasar (divalidasi sesuai role pada form registrasi)
    university: z.string().trim().max(120).optional(),
    faculty: z.string().trim().max(120).optional(),
    major: z.string().trim().max(120).optional(),
    skills: z.array(z.string().trim().min(1)).max(15).optional(),
    ownerName: z.string().trim().max(80).optional(),
    businessName: z.string().trim().max(100).optional(),
    businessType: z.string().trim().max(80).optional(),
    description: z.string().trim().max(1000).optional(),
    city: z.string().trim().max(80).optional(),
    province: z.string().trim().max(80).optional(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Konfirmasi kata sandi tidak cocok.",
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export const completeGoogleProfileSchema = z
  .object({
    role: z.enum(["umkm", "student"], {
      message: "Pilih peran UMKM atau Mahasiswa.",
    }),
    acceptedTerms: z.literal(true, {
      message: "Anda wajib menyetujui Syarat & Ketentuan serta Kebijakan Privasi.",
    }),
    fullName: z.string().trim().max(80).optional(),
    university: z.string().trim().max(120).optional(),
    faculty: z.string().trim().max(120).optional(),
    major: z.string().trim().max(120).optional(),
    skills: z.array(z.string().trim().min(1)).max(15).optional(),
    ownerName: z.string().trim().max(80).optional(),
    businessName: z.string().trim().max(100).optional(),
    businessType: z.string().trim().max(80).optional(),
    description: z.string().trim().max(1000).optional(),
    city: z.string().trim().min(2, "Kota/kabupaten wajib diisi.").max(80),
    province: z.string().trim().min(2, "Provinsi wajib dipilih.").max(80),
  })
  .superRefine((data, ctx) => {
    if (data.role === "student") {
      if (!data.fullName || data.fullName.length < 3) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["fullName"], message: "Nama lengkap minimal 3 karakter." });
      }
      if (!data.university || data.university.length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["university"],
          message: "Asal perguruan tinggi wajib diisi.",
        });
      }
      if (!data.major || data.major.length < 2) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["major"], message: "Program studi wajib diisi." });
      }
      if (!data.skills || data.skills.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["skills"],
          message: "Pilih atau tambahkan minimal 1 keahlian.",
        });
      }
    } else {
      if (!data.ownerName || data.ownerName.length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["ownerName"],
          message: "Nama pemilik/penanggung jawab minimal 3 karakter.",
        });
      }
      if (!data.businessName || data.businessName.length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["businessName"],
          message: "Nama usaha minimal 3 karakter.",
        });
      }
      if (!data.businessType || data.businessType.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["businessType"],
          message: "Pilih kategori usaha Anda.",
        });
      }
      if (!data.description || data.description.length < 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["description"],
          message: "Deskripsi usaha minimal 10 karakter.",
        });
      }
    }
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Kata sandi saat ini wajib diisi."),
    newPassword: z.string().min(8, "Kata sandi baru minimal 8 karakter."),
    confirmPassword: z.string().min(1, "Konfirmasi kata sandi wajib diisi."),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Konfirmasi kata sandi baru tidak cocok.",
  });

export const umkmProfileSchema = z.object({
  businessName: z.string().trim().min(3, "Nama usaha minimal 3 karakter.").max(100),
  ownerName: z.string().trim().min(3, "Nama pemilik minimal 3 karakter.").max(80),
  businessType: z.string().trim().min(2, "Kategori usaha wajib diisi.").max(80),
  description: z.string().trim().min(10, "Deskripsi usaha minimal 10 karakter.").max(1000),
  address: z.string().trim().max(250).default(""),
  city: z.string().trim().min(2, "Kota/Kabupaten wajib diisi.").max(80),
  province: z.string().trim().min(2, "Provinsi wajib diisi.").max(80),
  phone: z.string().trim().max(25).default(""),
  logoUrl: z.string().nullable().optional(),
});

export const studentProfileSchema = z.object({
  fullName: z.string().trim().min(3, "Nama lengkap minimal 3 karakter.").max(80),
  university: z.string().trim().min(3, "Asal perguruan tinggi wajib diisi.").max(120),
  faculty: z.string().trim().max(120).default(""),
  major: z.string().trim().min(2, "Program studi wajib diisi.").max(120),
  semester: z.coerce.number().int().min(1, "Semester minimal 1.").max(14, "Semester maksimal 14.").nullable().optional(),
  city: z.string().trim().min(2, "Kota/Kabupaten domisili wajib diisi.").max(80),
  province: z.string().trim().min(2, "Provinsi wajib diisi.").max(80),
  bio: z.string().trim().min(15, "Bio singkat minimal 15 karakter.").max(1000),
  skills: z.array(z.string().trim().min(1)).min(1, "Pilih atau tambahkan minimal 1 keahlian.").max(15),
  photoURL: z.string().nullable().optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(3, "Nama kategori minimal 3 karakter.").max(60),
  slug: z
    .string()
    .trim()
    .min(2, "Slug minimal 2 karakter.")
    .regex(/^[a-z0-9-]+$/, "Slug hanya boleh huruf kecil, angka, dan tanda hubung."),
  description: z.string().trim().min(5, "Deskripsi kategori minimal 5 karakter.").max(300),
  sortOrder: z.coerce.number().int().min(0).max(999).default(10),
  isActive: z.boolean().default(true),
});

export const servicePackageSchema = z.object({
  id: z.string().min(1),
  tier: z.enum(["basic", "standard", "premium"]),
  name: z.string().trim().min(2, "Nama paket minimal 2 karakter.").max(50),
  description: z.string().trim().min(5, "Deskripsi paket minimal 5 karakter.").max(300),
  price: z.coerce
    .number()
    .int("Harga harus bilangan bulat.")
    .min(PRICE_MIN, `Harga minimal Rp${PRICE_MIN.toLocaleString("id-ID")}.`)
    .max(PRICE_MAX, `Harga maksimal Rp${PRICE_MAX.toLocaleString("id-ID")}.`),
  durationDays: z.coerce.number().int().min(1, "Durasi minimal 1 hari.").max(60, "Durasi maksimal 60 hari."),
  revisions: z.coerce
    .number()
    .int("Batas revisi harus bilangan bulat.")
    .min(0, "Batas revisi minimal 0.")
    .max(REVISION_MAX, `Batas revisi tidak boleh melebihi ${REVISION_MAX} kali (tidak ada revisi tanpa batas).`),
  dpPercent: z.coerce
    .number()
    .int()
    .min(DP_MIN, `DP minimal ${DP_MIN}%.`)
    .max(DP_MAX, `DP maksimal ${DP_MAX}%.`),
  features: z.array(z.string().trim().min(2)).min(1, "Tambahkan minimal 1 poin cakupan paket.").max(10),
});

export const serviceSchema = z.object({
  title: z.string().trim().min(6, "Judul layanan minimal 6 karakter.").max(120),
  categoryId: z.string().trim().min(1, "Pilih kategori layanan."),
  description: z.string().trim().min(20, "Deskripsi layanan minimal 20 karakter.").max(2000),
  thumbnailUrl: z.string().trim().min(1, "Thumbnail layanan wajib diisi."),
  galleryUrls: z.array(z.string().trim().min(1)).default([]),
  packages: z.array(servicePackageSchema).min(1, "Sediakan minimal 1 paket layanan.").max(3, "Maksimal 3 paket layanan."),
  tags: z.array(z.string().trim().min(1)).max(10).default([]),
});

export const portfolioSchema = z.object({
  title: z.string().trim().min(4, "Judul portofolio minimal 4 karakter.").max(100),
  categoryId: z.string().trim().min(1, "Pilih kategori portofolio."),
  description: z.string().trim().min(10, "Deskripsi portofolio minimal 10 karakter.").max(1000),
  imageUrls: z.array(z.string().trim().min(1)).min(1, "Unggah minimal 1 gambar portofolio.").max(6),
  projectYear: z.coerce.number().int().min(2018).max(2030).nullable().optional(),
});

export const orderBriefSchema = z.object({
  title: z.string().trim().min(5, "Nama pekerjaan minimal 5 karakter.").max(120),
  serviceType: z.string().trim().min(2, "Jenis layanan wajib diisi.").max(80),
  description: z.string().trim().min(15, "Deskripsi kebutuhan minimal 15 karakter.").max(2000),
  goal: z.string().trim().min(5, "Tujuan desain/pekerjaan minimal 5 karakter.").max(500),
  references: z.array(attachmentSchema).max(5).default([]),
  referenceLinks: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(2048, "Tautan referensi terlalu panjang.")
        .refine((u) => isSafeHttpsUrl(u), "Tautan referensi wajib menggunakan alamat https:// yang valid."),
    )
    .max(5)
    .default([]),
  outputFormat: z.string().trim().min(3, "Ukuran atau format hasil wajib diisi.").max(200),
  requiredText: z.string().trim().min(3, "Teks yang harus dimasukkan wajib diisi.").max(1000),
  colorConcept: z.string().trim().min(3, "Warna atau konsep yang diinginkan wajib diisi.").max(300),
  deadline: z
    .string()
    .trim()
    .min(8, "Tenggat pekerjaan wajib dipilih.")
    .refine((val) => {
      const d = new Date(val);
      if (Number.isNaN(d.getTime())) return false;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return d.getTime() >= today.getTime();
    }, "Tenggat pekerjaan tidak boleh di masa lalu."),
  packageName: z.string().trim().min(1, "Paket layanan wajib dipilih."),
  revisionLimit: z.coerce.number().int().min(0).max(REVISION_MAX, `Batas revisi maksimal ${REVISION_MAX}.`),
  notes: z.string().trim().max(1000).default(""),
});

export const paymentProofSchema = z.object({
  method: z.enum(["simulasi_transfer_bank", "simulasi_ewallet"]),
  senderName: z.string().trim().min(3, "Nama pengirim minimal 3 karakter.").max(80),
  proof: attachmentSchema,
});

export const deliverableSchema = z.object({
  files: z.array(attachmentSchema).min(1, "Unggah minimal 1 file hasil pekerjaan.").max(8),
  note: z.string().trim().min(5, "Catatan hasil pekerjaan minimal 5 karakter.").max(1000),
});

export const revisionRequestSchema = z.object({
  note: z.string().trim().min(10, "Jelaskan poin revisi minimal 10 karakter.").max(1000),
  attachments: z.array(attachmentSchema).max(5).default([]),
});

export const reviewSchema = z.object({
  rating: z.coerce.number().int("Rating harus 1 sampai 5.").min(1, "Rating minimal 1.").max(5, "Rating maksimal 5."),
  comment: z.string().trim().min(10, "Ulasan minimal 10 karakter.").max(1000, "Ulasan maksimal 1000 karakter."),
});

export const commissionRuleInputSchema = z
  .object({
    scope: z.enum(["global", "category", "service"], {
      message: "Ruang lingkup aturan komisi tidak valid.",
    }),
    targetId: z.string().trim().min(1).max(128).nullable().default(null),
    targetName: z.string().trim().max(150).optional(),
    enabled: z.boolean(),
    type: z.enum(["percentage", "fixed"], {
      message: "Jenis komisi harus persentase atau nominal tetap.",
    }),
    value: z.coerce
      .number({ message: "Nilai komisi harus berupa angka." })
      .refine((v) => Number.isFinite(v), "Nilai komisi harus berupa angka valid.")
      .refine((v) => v >= 0, "Nilai komisi tidak boleh negatif."),
    minAmount: z
      .union([z.null(), z.literal(""), z.coerce.number()])
      .transform((v) => (v === "" || v === null || v === undefined ? null : v))
      .refine((v) => v === null || (Number.isFinite(v) && Number.isInteger(v) && v >= 0), {
        message: "Komisi minimum harus bilangan bulat Rupiah ≥ 0.",
      })
      .default(null),
    maxAmount: z
      .union([z.null(), z.literal(""), z.coerce.number()])
      .transform((v) => (v === "" || v === null || v === undefined ? null : v))
      .refine((v) => v === null || (Number.isFinite(v) && Number.isInteger(v) && v >= 0), {
        message: "Komisi maksimum harus bilangan bulat Rupiah ≥ 0.",
      })
      .default(null),
    note: z.string().trim().max(500, "Catatan perubahan maksimal 500 karakter.").default(""),
  })
  .superRefine((data, ctx) => {
    if (data.scope === "global" && data.targetId !== null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetId"],
        message: "Aturan global tidak boleh memiliki targetId.",
      });
    }
    if (data.scope !== "global" && (!data.targetId || data.targetId.trim().length === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["targetId"],
        message: data.scope === "category" ? "Pilih kategori untuk aturan khusus." : "Pilih layanan untuk aturan khusus.",
      });
    }
    if (data.type === "percentage" && (data.value < 0 || data.value > 100)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["value"],
        message: "Persentase komisi harus berada di antara 0 sampai 100%.",
      });
    }
    if (data.type === "fixed") {
      if (!Number.isInteger(data.value)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["value"],
          message: "Nominal tetap komisi harus bilangan bulat dalam Rupiah.",
        });
      }
      if (data.value > 100_000_000) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["value"],
          message: "Nominal tetap komisi terlalu besar.",
        });
      }
    }
    if (data.minAmount !== null && data.maxAmount !== null && data.minAmount > data.maxAmount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["maxAmount"],
        message: "Komisi maksimum tidak boleh lebih kecil dari komisi minimum.",
      });
    }
  });

export const commissionSimulateSchema = z.object({
  grossAmount: z.coerce
    .number({ message: "Harga layanan harus berupa angka." })
    .int("Harga layanan harus bilangan bulat dalam Rupiah.")
    .min(0, "Harga layanan tidak boleh negatif.")
    .max(1_000_000_000, "Harga layanan melebihi batas wajar."),
  categoryId: z.string().trim().max(128).nullable().optional(),
  serviceId: z.string().trim().max(128).nullable().optional(),
  /** Opsional: dipakai Admin untuk mensimulasikan draft aturan sebelum disimpan. */
  draftRule: z
    .object({
      scope: z.enum(["global", "category", "service"]).default("global"),
      targetId: z.string().trim().max(128).nullable().default(null),
      targetName: z.string().trim().max(150).optional(),
      enabled: z.boolean(),
      type: z.enum(["percentage", "fixed"]),
      value: z.coerce.number(),
      minAmount: z.number().int().min(0).nullable().optional(),
      maxAmount: z.number().int().min(0).nullable().optional(),
    })
    .optional(),
});

export const commissionRefundSchema = z.object({
  orderId: z.string().trim().min(1, "ID pesanan wajib diisi.").max(128),
  reason: z.string().trim().min(5, "Alasan koreksi refund minimal 5 karakter.").max(500),
});
