"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, GraduationCap, MailCheck, Plus, UserPlus, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { requiresEmailVerification, resolvePostAuthDestination } from "@/lib/auth-policy";
import {
  INDONESIA_PROVINCES,
  SUGGESTED_SKILLS,
  UMKM_BUSINESS_CATEGORIES,
} from "@/lib/constants";
import { cn, errorMessage } from "@/lib/utils";
import { loginWithGoogle, registerUser } from "@/services/auth.service";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get("role") === "student" ? "student" : "umkm";
  const { refresh } = useAuth();
  const toast = useToast();

  const [role, setRole] = useState<"umkm" | "student">(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Field Mahasiswa
  const [fullName, setFullName] = useState("");
  const [university, setUniversity] = useState("");
  const [faculty, setFaculty] = useState("");
  const [major, setMajor] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [customSkill, setCustomSkill] = useState("");

  // Field UMKM
  const [ownerName, setOwnerName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [businessType, setBusinessType] = useState(UMKM_BUSINESS_CATEGORIES[0]);
  const [description, setDescription] = useState("");

  // Lokasi Nasional
  const [province, setProvince] = useState("");
  const [city, setCity] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleSkill = (sk: string) => {
    setSkills((prev) => (prev.includes(sk) ? prev.filter((x) => x !== sk) : [...prev, sk]));
  };

  const addCustomSkill = () => {
    const clean = customSkill.trim();
    if (!clean) return;
    if (!skills.includes(clean)) setSkills((prev) => [...prev, clean]);
    setCustomSkill("");
  };

  const handleGoogleRegister = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const result = await loginWithGoogle();
      await refresh();
      if (result.status === "needs_profile") {
        toast.success("Akun Google terhubung dan otomatis terverifikasi! Lengkapi profil Anda.");
        router.push(`/lengkapi-profil?role=${role}`);
        return;
      }
      toast.success(`Akun sudah terdaftar. Selamat datang kembali, ${result.user.displayName}!`);
      router.push(
        resolvePostAuthDestination({
          hasUserDoc: true,
          role: result.user.role,
          emailVerified: result.emailVerified,
        }),
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setGoogleLoading(false);
    }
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

    setLoading(true);
    try {
      const result = await registerUser({
        role,
        email,
        password,
        confirmPassword,
        acceptedTerms,
        displayName: role === "student" ? fullName : businessName,
        ...(role === "student"
          ? { university, faculty, major, skills, city, province }
          : { ownerName, businessName, businessType, description, city, province }),
      });
      await refresh();

      if (requiresEmailVerification({ role: result.user.role, emailVerified: result.emailVerified })) {
        if (result.verificationEmailSent) {
          toast.success("Akun dibuat! Tautan verifikasi telah dikirim ke email Anda.");
        } else {
          toast.info("Akun dibuat! Klik kirim ulang pada halaman verifikasi untuk memverifikasi email Anda.");
        }
        router.push("/verifikasi-email");
        return;
      }

      toast.success("Pendaftaran berhasil! Selamat datang di KampusKarya.");
      router.push(
        resolvePostAuthDestination({
          hasUserDoc: true,
          role: result.user.role,
          emailVerified: result.emailVerified,
        }),
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <h1 className="text-xl font-bold text-slate-900">Daftar Akun KampusKarya</h1>
          <CardDescription>
            Terbuka untuk mahasiswa dari seluruh perguruan tinggi dan UMKM dari seluruh Indonesia.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
            >
              {error}
            </div>
          )}

          {/* Pilihan Peran */}
          <fieldset>
            <legend className="mb-1.5 block text-sm font-medium text-slate-800">
              Daftar sebagai <span className="text-red-600">*</span>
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

          {/* Daftar cepat dengan Google */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <GoogleAuthButton
              label={`Daftar Cepat dengan Google (${role === "umkm" ? "UMKM" : "Mahasiswa"})`}
              loading={googleLoading}
              disabled={loading}
              onClick={() => void handleGoogleRegister()}
            />
            <p className="text-center text-[11px] text-slate-600">
              Email akun Google terverifikasi otomatis. Setelah memilih akun Google, Anda cukup melengkapi profil.
            </p>
          </div>

          <div className="relative flex items-center" aria-hidden="true">
            <div className="grow border-t border-slate-200" />
            <span className="mx-3 shrink-0 text-xs font-medium text-slate-500">
              atau daftar dengan Email &amp; Kata Sandi
            </span>
            <div className="grow border-t border-slate-200" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {role === "student" ? (
              <div className="space-y-4">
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
              <div className="space-y-4">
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

            {/* Kredensial Akun */}
            <div className="space-y-4 border-t border-slate-100 pt-4">
              <p className="text-xs font-bold uppercase tracking-wide text-navy-800">Akun Login</p>
              <Input
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="nama@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Kata Sandi"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <Input
                  label="Konfirmasi Kata Sandi"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Ulangi kata sandi"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              <div className="flex items-start gap-2.5 rounded-lg border border-navy-200 bg-navy-50/60 px-3.5 py-2.5 text-xs text-navy-900">
                <MailCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy-800" aria-hidden="true" />
                <p>
                  Setelah mendaftar dengan Email &amp; Kata Sandi, Anda wajib mengklik tautan verifikasi yang dikirim
                  ke email sebelum dapat mengakses dashboard.
                </p>
              </div>
            </div>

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

            <Button type="submit" className="w-full" size="lg" loading={loading} disabled={googleLoading}>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Buat Akun {role === "umkm" ? "UMKM" : "Mahasiswa"}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-600">
            Sudah punya akun?{" "}
            <Link href="/login" className="font-semibold text-navy-800 hover:underline">
              Masuk di sini
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md py-12">
          <LoadingState />
        </div>
      }
    >
      <RegisterFormContent />
    </Suspense>
  );
}
