"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ROLE_HOME, ROLE_LABEL } from "@/lib/constants";
import type { Role } from "@/types";
import { Button, buttonClasses } from "@/components/ui/Button";
import { LoadingState } from "@/components/ui/StateViews";

export function RoleGuard({
  allowedRole,
  children,
}: {
  allowedRole: Role;
  children: React.ReactNode;
}) {
  const { uid, user, loading, needsProfileCompletion, needsEmailVerification, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!uid) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (needsProfileCompletion) {
      router.replace("/lengkapi-profil");
      return;
    }
    if (user && user.status === "active" && needsEmailVerification) {
      router.replace("/verifikasi-email");
    }
  }, [loading, uid, user, needsProfileCompletion, needsEmailVerification, router, pathname]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md">
          <LoadingState message="Memeriksa sesi dan hak akses..." />
        </div>
      </div>
    );
  }

  if (!uid || !user) return null;

  if (user.status === "suspended") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-xl border border-red-200 bg-white p-6 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-700">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-slate-900">Akun Ditangguhkan</h1>
          <p className="mt-2 text-sm text-slate-600">
            Akun Anda sedang dinonaktifkan oleh administrator. Silakan hubungi tim KampusKarya untuk informasi lebih
            lanjut.
          </p>
          <Button variant="secondary" className="mt-5" onClick={() => void signOut().then(() => router.push("/login"))}>
            Keluar
          </Button>
        </div>
      </div>
    );
  }

  if (needsEmailVerification) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-md">
          <LoadingState message="Mengalihkan ke halaman verifikasi email..." />
        </div>
      </div>
    );
  }

  if (user.role !== allowedRole) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-700">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-slate-900">Akses Ditolak</h1>
          <p className="mt-2 text-sm text-slate-600">
            Halaman ini khusus untuk akun <strong>{ROLE_LABEL[allowedRole]}</strong>. Anda saat ini masuk sebagai{" "}
            <strong>{ROLE_LABEL[user.role]}</strong>.
          </p>
          <div className="mt-5 flex justify-center gap-2">
            <Link href={ROLE_HOME[user.role]} className={buttonClasses()}>
              Ke Dashboard {ROLE_LABEL[user.role]}
            </Link>
            <Link href="/" className={buttonClasses({ variant: "secondary" })}>
              Beranda
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
