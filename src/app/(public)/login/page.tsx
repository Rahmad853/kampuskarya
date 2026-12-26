"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FlaskConical, LogIn } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/data/demo/seed";
import { IS_DEMO } from "@/lib/env";
import { ROLE_HOME, ROLE_LABEL } from "@/lib/constants";
import { errorMessage } from "@/lib/utils";
import { loginUser, requestPasswordReset } from "@/services/auth.service";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Modal";
import { LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next");
  const { refresh } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  const resolveRedirectTarget = (role: keyof typeof ROLE_HOME): string => {
    const home = ROLE_HOME[role];
    if (!nextUrl || !nextUrl.startsWith("/") || nextUrl.startsWith("//")) return home;
    if (nextUrl.startsWith("/dashboard/") && nextUrl !== home && !nextUrl.startsWith(`${home}/`)) {
      return home;
    }
    return nextUrl;
  };

  const doLogin = async (loginEmail: string, loginPass: string) => {
    setError(null);
    setLoading(true);
    try {
      const logged = await loginUser({ email: loginEmail, password: loginPass });
      await refresh();
      toast.success(`Selamat datang, ${logged.displayName}!`);
      router.push(resolveRedirectTarget(logged.role));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await doLogin(email, password);
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetLoading(true);
    try {
      await requestPasswordReset(resetEmail);
      toast.success("Tautan reset kata sandi telah dikirim ke email Anda.");
      setResetOpen(false);
      setResetEmail("");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className={IS_DEMO ? "lg:col-span-6" : "lg:col-span-6 lg:col-start-4"}>
          <Card>
            <CardHeader>
              <h1 className="text-xl font-bold text-slate-900">Masuk ke KampusKarya</h1>
              <CardDescription>Gunakan email dan kata sandi akun UMKM, Mahasiswa, atau Admin.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                    {error}
                  </div>
                )}
                <Input
                  label="Email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
                <Input
                  label="Kata Sandi"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => setResetOpen(true)}
                    className="text-xs font-medium text-navy-800 hover:underline"
                  >
                    Lupa kata sandi?
                  </button>
                </div>
                <Button type="submit" className="w-full" size="lg" loading={loading}>
                  <LogIn className="h-4 w-4" />
                  Masuk
                </Button>
              </form>

              <p className="mt-5 text-center text-sm text-slate-600">
                Belum memiliki akun?{" "}
                <Link href="/register" className="font-semibold text-navy-800 hover:underline">
                  Daftar sekarang
                </Link>
              </p>
            </CardContent>
          </Card>
        </div>

        {IS_DEMO && (
          <div className="lg:col-span-6">
            <Card className="border-amber-200 bg-amber-50/40">
              <CardHeader className="border-amber-200/80">
                <div className="flex items-center gap-2">
                  <FlaskConical className="h-4 w-4 text-amber-700" />
                  <CardTitle className="text-base">Akun Demo Cepat (Mode DEMO Lokal)</CardTitle>
                </div>
                <CardDescription>
                  Kata sandi semua akun demo: <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs font-bold">{DEMO_PASSWORD}</code>.
                  Klik salah satu akun di bawah untuk langsung masuk dan menguji alur MVP.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {DEMO_ACCOUNTS.map((acc) => (
                  <div
                    key={acc.uid}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-xs font-bold text-slate-900">{acc.name}</p>
                        <Badge tone={acc.role === "admin" ? "danger" : acc.role === "student" ? "navy" : "success"}>
                          {ROLE_LABEL[acc.role]}
                        </Badge>
                      </div>
                      <p className="truncate text-[11px] text-slate-500">{acc.email}</p>
                      <p className="mt-0.5 text-[11px] text-slate-600">{acc.note}</p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={loading}
                      aria-label={`Masuk sebagai ${acc.name}`}
                      onClick={() => {
                        setEmail(acc.email);
                        setPassword(DEMO_PASSWORD);
                        void doLogin(acc.email, DEMO_PASSWORD);
                      }}
                    >
                      Masuk
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title="Reset Kata Sandi" size="sm">
        <form onSubmit={handleReset} className="space-y-4">
          <p className="text-sm text-slate-600">
            Masukkan email akun Anda. Kami akan mengirimkan tautan pemulihan kata sandi (tersedia pada mode Firebase).
          </p>
          <Input
            label="Email"
            type="email"
            value={resetEmail}
            onChange={(e) => setResetEmail(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setResetOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={resetLoading}>
              Kirim Tautan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md py-12"><LoadingState /></div>}>
      <LoginFormContent />
    </Suspense>
  );
}
