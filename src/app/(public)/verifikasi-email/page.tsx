"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FlaskConical, LogOut, Mail, RefreshCw, Send } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { simulateDemoEmailVerification } from "@/data/demo/demo-backend";
import { requiresEmailVerification, resolvePostAuthDestination } from "@/lib/auth-policy";
import { IS_DEMO } from "@/lib/env";
import { errorMessage } from "@/lib/utils";
import { resendVerificationEmail } from "@/services/auth.service";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/Card";
import { LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";

const RESEND_COOLDOWN_SEC = 60;

export default function VerifyEmailPage() {
  const router = useRouter();
  const {
    uid,
    user,
    authProfile,
    emailVerified,
    loading: authLoading,
    needsProfileCompletion,
    reloadAuth,
    signOut,
  } = useAuth();
  const toast = useToast();

  const [checking, setChecking] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  useEffect(() => {
    if (authLoading) return;
    if (!uid) {
      router.replace("/login");
      return;
    }
    if (needsProfileCompletion) {
      router.replace("/lengkapi-profil");
      return;
    }
    if (user && !requiresEmailVerification({ role: user.role, emailVerified })) {
      router.replace(
        resolvePostAuthDestination({
          hasUserDoc: true,
          role: user.role,
          emailVerified,
        }),
      );
    }
  }, [authLoading, uid, user, emailVerified, needsProfileCompletion, router]);

  const handleCheckStatus = useCallback(
    async (silent = false) => {
      if (!uid) return;
      setChecking(true);
      setInfoMessage(null);
      try {
        const refreshed = await reloadAuth();
        if (refreshed?.emailVerified && user) {
          toast.success("Email berhasil diverifikasi! Mengarahkan ke dashboard...");
          router.replace(
            resolvePostAuthDestination({
              hasUserDoc: true,
              role: user.role,
              emailVerified: true,
            }),
          );
          return;
        }
        if (!silent) {
          setInfoMessage(
            "Email Anda masih tercatat belum diverifikasi. Pastikan Anda sudah membuka tautan di kotak masuk atau folder Spam/Promosi.",
          );
        }
      } catch (err) {
        if (!silent) toast.error(errorMessage(err));
      } finally {
        setChecking(false);
      }
    },
    [uid, reloadAuth, user, router, toast],
  );

  // Periksa otomatis ketika pengguna kembali dari tab Gmail/email
  useEffect(() => {
    if (IS_DEMO || !uid) return;
    const onFocus = () => {
      void handleCheckStatus(true);
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [uid, handleCheckStatus]);

  const handleResend = async () => {
    setResending(true);
    setInfoMessage(null);
    try {
      await resendVerificationEmail();
      setCooldown(RESEND_COOLDOWN_SEC);
      toast.success("Tautan verifikasi email baru telah dikirim.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setResending(false);
    }
  };

  const handleDemoSimulateVerify = async () => {
    simulateDemoEmailVerification();
    await reloadAuth();
    if (user) {
      toast.success("Verifikasi email simulasi DEMO selesai!");
      router.replace(
        resolvePostAuthDestination({
          hasUserDoc: true,
          role: user.role,
          emailVerified: true,
        }),
      );
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
  };

  if (authLoading || !uid || !user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <LoadingState message="Memeriksa status verifikasi email..." />
      </div>
    );
  }

  const targetEmail = user.email || authProfile?.email || "";

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6 lg:px-8">
      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-800">
            <Mail className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Verifikasi Email Anda</h1>
          <CardDescription>
            Untuk keamanan akun, silakan konfirmasi alamat email Anda sebelum masuk ke dashboard KampusKarya.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
            <p className="text-xs font-medium text-slate-600">Tautan verifikasi dikirim ke:</p>
            <p className="mt-1 break-all text-sm font-bold text-navy-900">{targetEmail}</p>
          </div>

          <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
            <li>Buka kotak masuk email Anda (periksa juga folder <strong>Spam</strong> atau <strong>Promosi</strong>).</li>
            <li>Klik tautan verifikasi dari KampusKarya / Firebase Auth.</li>
            <li>Kembali ke halaman ini lalu klik tombol <strong>Saya Sudah Verifikasi</strong> di bawah.</li>
          </ol>

          {infoMessage && (
            <div
              role="status"
              className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900"
            >
              {infoMessage}
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            <Button size="lg" className="w-full" loading={checking} onClick={() => void handleCheckStatus(false)}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Saya Sudah Verifikasi (Periksa Ulang)
            </Button>

            <Button
              variant="secondary"
              className="w-full"
              loading={resending}
              disabled={cooldown > 0}
              onClick={() => void handleResend()}
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {cooldown > 0 ? `Kirim Ulang dalam ${cooldown} detik` : "Kirim Ulang Email Verifikasi"}
            </Button>
          </div>

          {IS_DEMO && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
              <div className="flex items-start gap-2.5">
                <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <div className="space-y-2">
                  <p className="text-xs font-bold text-amber-900">Mode DEMO Lokal</p>
                  <p className="text-xs text-amber-800">
                    Mode DEMO tidak mengirim email sungguhan. Gunakan tombol di bawah khusus untuk mensimulasikan
                    klik tautan verifikasi email selama pengujian lokal.
                  </p>
                  <Button size="sm" variant="secondary" onClick={() => void handleDemoSimulateVerify()}>
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Simulasikan Verifikasi Email (DEMO)
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="border-t border-slate-100 pt-4 text-center">
            <Button variant="ghost" size="sm" onClick={() => void handleSignOut()}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Keluar / Gunakan Akun Lain
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
