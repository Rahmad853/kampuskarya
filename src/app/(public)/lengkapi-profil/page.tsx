"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, CheckCircle2, GraduationCap, LogOut, Plus, UserCheck, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolvePostAuthDestination } from "@/lib/auth-policy";
import { INDONESIA_PROVINCES, SUGGESTED_SKILLS, UMKM_BUSINESS_CATEGORIES } from "@/lib/constants";
import { cn, errorMessage, initials } from "@/lib/utils";
import { completeOAuthProfile } from "@/services/auth.service";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";

function CompleteProfileContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get("role") === "student" ? "student" : "umkm";
  const { uid, user, authProfile, emailVerified, loading: authLoading, refresh, signOut } = useAuth();
  const toast = useToast();

  const [role, setRole] = useState<"umkm" | "student">(initialRole);
  const [fullName, setFullName] = useState("");
  const [university, setUniversity] = useState("");
  const [faculty, setFaculty] = useState("");
  const [major, setMajor] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState("");

  const [ownerName, setOwnerName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState(UMKM_BUSINESS_CATEGORIES[0]);
  const [description, setDescription] = useState("");

  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [prefilled, setPrefilled] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authProfile?.displayName && !prefilled) {
      setFullName(authProfile.displayName);
      setOwnerName(authProfile.displayName);
      setPrefilled(true);
    }
  }, [authProfile, prefilled]);

  useEffect(() => {
    if (authLoading) return;
    if (!uid) {
      router.replace("/login");
      return;
    }
    if (user) {
      router.replace(
        resolvePostAuthDestination({
          hasUserDoc: true,
          role: user.role,
          emailVerified,
        }),
      );
    }
  }, [authLoading, uid, user, emailVerified, router]);

  const toggleSkill = (sk: string) => {
    setSkills((prev) => (prev.includes(sk) ? prev.filter((x) => x !== sk) : [...prev, sk]));
  };

  const addCustomSkill = () => {
    const clean = customSkill.trim();
    if (!clean) return;
    if (!skills.includes(clean)) setSkills((prev) => [...prev, clean]);
    setCustomSkill("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (role === "student") {
      if (fullName.trim().length < 3) return setError("Nama lengkap minimal 3 karakter.");
      if (university.trim().length < 3) return setError("Asal perguruan tinggi wajib diisi.");
      if (major.trim().length < 2) return setError("Program studi wajib diisi.");
      if (!province) return setError("Pilih provinsi domisili Anda.");
      if (city.trim().length < 2) return setError("Kota/kabupaten wajib diisi.");
      if (skills.length === 0) return setError("Pilih atau tambahkan minimal 1 keahlian.");
    } else {
      if (ownerName.trim().length < 3) return setError("Nama pemilik/penanggung jawab minimal 3 karakter.");
      if (businessName.trim().length < 3) return setError("Nama usaha minimal 3 karakter.");
      if (!businessType) return setError("Pilih kategori usaha Anda.");
      if (!province) return setError("Pilih provinsi lokasi usaha.");
      if (city.trim().length < 2) return setError("Kota/kabupaten usaha wajib diisi.");
      if (description.trim().length < 10) return setError("Deskripsi usaha minimal 10 karakter.");
    }
    if (!acceptedTerms) {
      return setError("Anda wajib mencentang persetujuan Syarat & Ketentuan serta Kebijakan Privasi.");
    }

    setSubmitting(true);
    try {
      const created = await completeOAuthProfile({
        role,
        acceptedTerms,
        province,
        city,
        ...(role === "student"
          ? { fullName, university, faculty, major, skills }
          : { ownerName, businessName, businessType, description }),
      });
      await refresh();
      toast.success("Profil berhasil disimpan! Selamat datang di KampusKarya.");
      router.replace(
        resolvePostAuthDestination({
          hasUserDoc: true,
          role: created.role,
          emailVerified: authProfile?.emailVerified ?? true,
        }),
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    await signOut();
    router.replace("/login");
  };

  if (authLoading || !uid || user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <LoadingState message="Memuat sesi akun Google Anda..." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <h1 className="text-xl font-bold text-slate-900">Lengkapi Profil KampusKarya</h1>
          <CardDescription>
            Satu langkah terakhir — pilih peran Anda (UMKM atau Mahasiswa) dan lengkapi profil agar siap menggunakan
            KampusKarya.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Info akun Google terhubung */}
          <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              {authProfile?.photoURL ? (
                <img
                  src={authProfile.photoURL}
                  alt={authProfile.displayName || "Avatar Google"}
                  className="h-10 w-10 rounded-full border border-emerald-200 object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-white">
                  {initials(authProfile?.displayName || authProfile?.email || "G")}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  {authProfile?.displayName || "Akun Google"}
                </p>
                <p className="truncate text-xs text-slate-600">{authProfile?.email}</p>
              </div>
            </div>
            <Badge tone="success">
              <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
              Email Google Terverifikasi
            </Badge>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <fieldset>
              <legend className="mb-1.5 block text-sm font-medium text-slate-800">
                Pilih peran Anda <span className="text-red-600">*</span>
              </legend>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  aria-pressed={role === "umkm"}
                  onClick={() => {
                    setRole("umkm");
                    setError(null);
                  }}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors",
                    role === "umkm"
                      ? "border-navy-800 bg-navy-50 text-navy-900"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                  )}
                >
                  <Building2 className="h-5 w-5 text-navy-800" aria-hidden="true" />
                  <span className="mt-2 text-sm font-bold">UMKM (Pemesan Jasa)</span>
                  <span className="mt-0.5 text-xs text-slate-600">
                    Cari dan pesan layanan kreatif &amp; digital untuk bisnis Anda
                  </span>
                </button>
                <button
                  type="button"
                  aria-pressed={role === "student"}
                  onClick={() => {
                    setRole("student");
                    setError(null);
                  }}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors",
                    role === "student"
                      ? "border-navy-800 bg-navy-50 text-navy-900"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                  )}
                >
                  <GraduationCap className="h-5 w-5 text-navy-800" aria-hidden="true" />
                  <span className="mt-2 text-sm font-bold">Mahasiswa (Penyedia Jasa)</span>
                  <span className="mt-0.5 text-xs text-slate-600">
                    Tawarkan keahlian digital, bangun portofolio &amp; terima proyek UMKM
                  </span>
                </button>
              </div>
            </fieldset>

            {role === "student" ? (
              <div className="space-y-4 border-t border-slate-100 pt-4">
                <p className="text-xs font-bold uppercase tracking-wide text-navy-800">Data Mahasiswa</p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Nama Lengkap"
                    placeholder="Contoh: Ahmad Fauzan"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                  <Input
                    label="Asal Perguruan Tinggi"
                    placeholder="Contoh: Universitas Gadjah Mada / ITB / Unhas"
                    value={university}
                    onChange={(e) => setUniversity(e.target.value)}
                    required
                  />
                  <Input
                    label="Fakultas"
                    placeholder="Contoh: Fakultas Ilmu Komputer"
                    value={faculty}
                    onChange={(e) => setFaculty(e.target.value)}
                  />
                  <Input
                    label="Program Studi"
                    placeholder="Contoh: Desain Komunikasi Visual / Informatika"
                    value={major}
                    onChange={(e) => setMajor(e.target.value)}
                    required
                  />
                  <Select label="Provinsi" value={province} onChange={(e) => setProvince(e.target.value)} required>
                    <option value="">Pilih Provinsi</option>
                    {INDONESIA_PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </Select>
                  <Input
                    label="Kota / Kabupaten"
                    placeholder="Contoh: Bandung, Surabaya, Makassar"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    required
                  />
                </div>

                <fieldset className="space-y-2">
                  <legend className="block text-sm font-medium text-slate-800">
                    Keahlian <span className="text-red-600">*</span>
                  </legend>
                  <div className="flex flex-wrap gap-1.5">
                    {SUGGESTED_SKILLS.slice(0, 14).map((sk) => {
                      const active = skills.includes(sk);
                      return (
                        <button
                          key={sk}
                          type="button"
                          onClick={() => toggleSkill(sk)}
                          className={cn(
                            "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                            active
                              ? "border-navy-800 bg-navy-800 text-white"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                          )}
                        >
                          {sk}
                        </button>
                      );
                    })}
                  </div>
                  {skills.filter((s) => !SUGGESTED_SKILLS.slice(0, 14).includes(s)).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {skills
                        .filter((s) => !SUGGESTED_SKILLS.slice(0, 14).includes(s))
                        .map((sk) => (
                          <span
                            key={sk}
                            className="inline-flex items-center gap-1 rounded-full bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-800"
                          >
                            {sk}
                            <button type="button" onClick={() => toggleSkill(sk)} aria-label={`Hapus ${sk}`}>
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))}
                    </div>
                  )}
                  <div className="flex gap-2 pt-1 sm:max-w-sm">
                    <Input
                      aria-label="Tambah keahlian lain"
                      placeholder="Tambah keahlian lain..."
                      value={customSkill}
                      onChange={(e) => setCustomSkill(e.target.value)}
                    />
                    <Button type="button" variant="secondary" size="sm" onClick={addCustomSkill}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      Tambah
                    </Button>
                  </div>
                </fieldset>
              </div>
            ) : (
              <div className="space-y-4 border-t border-slate-100 pt-4">
                <p className="text-xs font-bold uppercase tracking-wide text-navy-800">Data Usaha UMKM</p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Nama Pemilik / Penanggung Jawab"
                    placeholder="Contoh: Budi Santoso"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    required
                  />
                  <Input
                    label="Nama Usaha"
                    placeholder="Contoh: Kedai Kopi Nusantara"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    required
                  />
                  <Select
                    label="Kategori Usaha"
                    value={businessType}
                    onChange={(e) => setBusinessType(e.target.value)}
                    required
                  >
                    {UMKM_BUSINESS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </Select>
                  <Select label="Provinsi" value={province} onChange={(e) => setProvince(e.target.value)} required>
                    <option value="">Pilih Provinsi</option>
                    {INDONESIA_PROVINCES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </Select>
                  <div className="sm:col-span-2">
                    <Input
                      label="Kota / Kabupaten"
                      placeholder="Contoh: Semarang, Yogyakarta, Medan, Makassar"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <Textarea
                  label="Deskripsi Singkat Usaha"
                  placeholder="Ceritakan produk/jasa usaha Anda serta kebutuhan promosi digital yang sedang dicari..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  required
                />
              </div>
            )}

            <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs leading-relaxed text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                required
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-navy-800 focus:ring-navy-700"
              />
              <span>
                Saya telah membaca dan menyetujui{" "}
                <Link
                  href="/syarat-ketentuan"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-navy-800 underline"
                >
                  Syarat &amp; Ketentuan
                </Link>{" "}
                serta{" "}
                <Link
                  href="/privasi"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-navy-800 underline"
                >
                  Kebijakan Privasi
                </Link>{" "}
                KampusKarya (termasuk pemrosesan data akun/KTM dan mekanisme pembayaran DP bertahap verifikasi manual Admin).
              </span>
            </label>

            <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:justify-between">
              <Button type="button" variant="ghost" onClick={() => void handleCancel()} disabled={submitting}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Batalkan &amp; Ganti Akun
              </Button>
              <Button type="submit" size="lg" loading={submitting}>
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                Simpan &amp; Masuk Dashboard
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function CompleteProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md py-12">
          <LoadingState />
        </div>
      }
    >
      <CompleteProfileContent />
    </Suspense>
  );
}
