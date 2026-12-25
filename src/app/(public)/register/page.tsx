"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Building2, GraduationCap, UserPlus } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ROLE_HOME } from "@/lib/constants";
import { cn, errorMessage } from "@/lib/utils";
import { registerUser } from "@/services/auth.service";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/FormControls";
import { LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get("role") === "student" ? "student" : "umkm";
  const { refresh } = useAuth();
  const toast = useToast();

  const [role, setRole] = useState<"umkm" | "student">(initialRole);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const created = await registerUser({ displayName, email, role, password, confirmPassword });
      await refresh();
      toast.success("Pendaftaran berhasil! Silakan lengkapi profil Anda.");
      router.push(ROLE_HOME[created.role]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:px-6 lg:px-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Daftar Akun KampusKarya</CardTitle>
          <CardDescription>Pilih peran Anda sebagai pelaku UMKM atau mahasiswa penyedia jasa.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-800">
                Daftar sebagai <span className="text-red-600">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole("umkm")}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors",
                    role === "umkm"
                      ? "border-navy-800 bg-navy-50 text-navy-900"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                  )}
                >
                  <Building2 className="h-5 w-5 text-navy-800" />
                  <span className="mt-2 text-sm font-bold">UMKM</span>
                  <span className="mt-0.5 text-xs text-slate-600">Memesan jasa digital untuk usaha</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole("student")}
                  className={cn(
                    "flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors",
                    role === "student"
                      ? "border-navy-800 bg-navy-50 text-navy-900"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                  )}
                >
                  <GraduationCap className="h-5 w-5 text-navy-800" />
                  <span className="mt-2 text-sm font-bold">Mahasiswa</span>
                  <span className="mt-0.5 text-xs text-slate-600">Menawarkan jasa &amp; portofolio</span>
                </button>
              </div>
            </div>

            <Input
              label={role === "umkm" ? "Nama Usaha / UMKM" : "Nama Lengkap Mahasiswa"}
              placeholder={role === "umkm" ? "Contoh: Kedai Kopi Nusantara" : "Contoh: Ahmad Fauzan"}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />

            <Input
              label="Email"
              type="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <Input
              label="Kata Sandi"
              type="password"
              placeholder="Minimal 8 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <Input
              label="Konfirmasi Kata Sandi"
              type="password"
              placeholder="Ulangi kata sandi"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              <UserPlus className="h-4 w-4" />
              Buat Akun {role === "umkm" ? "UMKM" : "Mahasiswa"}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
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
    <Suspense fallback={<div className="mx-auto max-w-md py-12"><LoadingState /></div>}>
      <RegisterFormContent />
    </Suspense>
  );
}
