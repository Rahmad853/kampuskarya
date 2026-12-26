import type {
  CommissionFeeType,
  CommissionRuleScope,
  CommissionStatus,
  PaymentMethod,
  PaymentSimulationStatus,
  PaymentStatus,
  Role,
  VerificationStatus,
} from "@/types";
import type { BadgeTone } from "./order-status";

export const ROLE_LABEL: Record<Role, string> = {
  umkm: "UMKM",
  student: "Mahasiswa",
  admin: "Admin",
};

export const ROLE_HOME: Record<Role, string> = {
  umkm: "/dashboard/umkm",
  student: "/dashboard/mahasiswa",
  admin: "/dashboard/admin",
};

export const VERIFICATION_META: Record<VerificationStatus, { label: string; tone: BadgeTone }> = {
  unverified: { label: "Belum Diverifikasi", tone: "neutral" },
  pending: { label: "Menunggu Verifikasi", tone: "warning" },
  verified: { label: "Terverifikasi", tone: "success" },
  rejected: { label: "Verifikasi Ditolak", tone: "danger" },
};

export const PAYMENT_STATUS_META: Record<PaymentSimulationStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: "Menunggu Verifikasi", tone: "warning" },
  approved: { label: "Disetujui", tone: "success" },
  rejected: { label: "Ditolak", tone: "danger" },
};

export const ORDER_PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  none: "Belum Dibayar",
  pending: "Menunggu Verifikasi",
  approved: "Disetujui",
  rejected: "Ditolak",
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  simulasi_transfer_bank: "Simulasi Transfer Bank",
  simulasi_ewallet: "Simulasi E-Wallet",
};

export const COMMISSION_STATUS_META: Record<CommissionStatus, { label: string; tone: BadgeTone }> = {
  estimated: { label: "Estimasi", tone: "warning" },
  earned: { label: "Diperoleh", tone: "success" },
  cancelled: { label: "Batal", tone: "neutral" },
};

export const COMMISSION_SCOPE_LABEL: Record<CommissionRuleScope, string> = {
  global: "Global",
  category: "Kategori",
  service: "Layanan",
};

export const COMMISSION_TYPE_LABEL: Record<CommissionFeeType, string> = {
  percentage: "Persentase (%)",
  fixed: "Nominal Tetap (Rp)",
};

/** Rekening fiktif untuk SIMULASI. Tidak ada uang sungguhan yang diproses. */
export const SIMULATED_PAYMENT_ACCOUNTS = [
  { method: "simulasi_transfer_bank" as PaymentMethod, provider: "Bank Simulasi", number: "0000-1234-5678", holder: "KampusKarya (SIMULASI)" },
  { method: "simulasi_ewallet" as PaymentMethod, provider: "E-Wallet Simulasi", number: "0800-0000-0000", holder: "KampusKarya (SIMULASI)" },
];

export const PRICE_MIN = 10_000;
export const PRICE_MAX = 5_000_000;
export const REVISION_MAX = 5;
export const DP_MIN = 30;
export const DP_MAX = 100;
export const MAX_UPLOAD_MB = 4.5;

export const SUGGESTED_SKILLS = [
  "Desain Grafis",
  "Desain Poster",
  "Desain Logo",
  "Desain Menu",
  "Spanduk & Banner",
  "Konten Instagram",
  "Katalog Digital",
  "Pembuatan Website",
  "UI/UX Design",
  "Editing Video",
  "Video Pendek (Reels/TikTok)",
  "Penulisan Artikel",
  "Copywriting",
  "Fotografi Produk",
  "Ilustrasi",
  "Canva",
  "Figma",
  "Adobe Illustrator",
  "Adobe Photoshop",
  "CapCut / Premiere Pro",
];

export const UMKM_BUSINESS_CATEGORIES = [
  "Kuliner & Minuman",
  "Fashion & Busana",
  "Kerajinan & Produk Kreatif",
  "Jasa & Layanan",
  "Ritel & Toko Kelontong",
  "Pertanian & Olahan Pangan",
  "Kesehatan & Kecantikan",
  "Pendidikan & Pelatihan",
  "Properti & Akomodasi",
  "Lainnya",
];

export const INDONESIA_PROVINCES = [
  "Aceh",
  "Sumatera Utara",
  "Sumatera Barat",
  "Riau",
  "Kepulauan Riau",
  "Jambi",
  "Sumatera Selatan",
  "Kepulauan Bangka Belitung",
  "Bengkulu",
  "Lampung",
  "DKI Jakarta",
  "Jawa Barat",
  "Banten",
  "Jawa Tengah",
  "DI Yogyakarta",
  "Jawa Timur",
  "Bali",
  "Nusa Tenggara Barat",
  "Nusa Tenggara Timur",
  "Kalimantan Barat",
  "Kalimantan Tengah",
  "Kalimantan Selatan",
  "Kalimantan Timur",
  "Kalimantan Utara",
  "Sulawesi Utara",
  "Gorontalo",
  "Sulawesi Tengah",
  "Sulawesi Barat",
  "Sulawesi Selatan",
  "Sulawesi Tenggara",
  "Maluku",
  "Maluku Utara",
  "Papua",
  "Papua Barat",
  "Papua Barat Daya",
  "Papua Tengah",
  "Papua Pegunungan",
  "Papua Selatan",
];
