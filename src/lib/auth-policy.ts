import { ROLE_HOME } from "@/lib/constants";
import { isSafeInternalPath } from "@/lib/utils";
import type { Role } from "@/types";

/**
 * Menentukan apakah akun wajib menyelesaikan verifikasi email sebelum masuk dashboard / memanggil API.
 * - Akun Admin dibebaskan agar akses administratif tidak terkunci.
 * - Akun Google OAuth secara otomatis berstatus `emailVerified = true` dari Firebase Auth.
 * - Akun UMKM & Mahasiswa yang mendaftar dengan Email + Kata Sandi wajib memverifikasi email.
 */
export function requiresEmailVerification(params: {
  role: Role;
  emailVerified: boolean;
}): boolean {
  if (params.role === "admin") return false;
  return !params.emailVerified;
}

/**
 * Pengguna hanya dapat menggunakan formulir ubah kata sandi jika memiliki provider "password".
 * Akun yang masuk khusus lewat Google mengelola kata sandinya di Google Account.
 */
export function canUsePasswordChange(providers: string[]): boolean {
  return providers.includes("password");
}

/**
 * Menentukan tujuan redirect pasca-autentikasi yang aman (mencegah open redirect dan lintas-role).
 */
export function resolvePostAuthDestination(params: {
  hasUserDoc: boolean;
  role?: Role | null;
  emailVerified: boolean;
  nextUrl?: string | null;
  preferredRole?: "umkm" | "student" | null;
}): string {
  if (!params.hasUserDoc || !params.role) {
    return params.preferredRole ? `/lengkapi-profil?role=${params.preferredRole}` : "/lengkapi-profil";
  }

  if (requiresEmailVerification({ role: params.role, emailVerified: params.emailVerified })) {
    return "/verifikasi-email";
  }

  const home = ROLE_HOME[params.role];
  if (!isSafeInternalPath(params.nextUrl)) return home;
  const target = params.nextUrl!.trim();

  if (target === "/login" || target === "/register" || target === "/lengkapi-profil" || target === "/verifikasi-email") {
    return home;
  }

  if (target.startsWith("/dashboard/") && target !== home && !target.startsWith(`${home}/`)) {
    return home;
  }

  return target;
}
