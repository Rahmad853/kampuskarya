import assert from "node:assert/strict";
import test from "node:test";
import {
  canUsePasswordChange,
  requiresEmailVerification,
  resolvePostAuthDestination,
} from "../src/lib/auth-policy";
import { errorMessage } from "../src/lib/utils";
import { completeGoogleProfileSchema, validate } from "../src/lib/validators";

test("requiresEmailVerification mewajibkan verifikasi untuk UMKM & Mahasiswa, membebaskan Admin & akun terverifikasi", () => {
  assert.equal(requiresEmailVerification({ role: "umkm", emailVerified: false }), true);
  assert.equal(requiresEmailVerification({ role: "student", emailVerified: false }), true);
  assert.equal(requiresEmailVerification({ role: "umkm", emailVerified: true }), false);
  assert.equal(requiresEmailVerification({ role: "student", emailVerified: true }), false);
  assert.equal(requiresEmailVerification({ role: "admin", emailVerified: false }), false);
  assert.equal(requiresEmailVerification({ role: "admin", emailVerified: true }), false);
});

test("canUsePasswordChange hanya mengizinkan akun dengan provider password", () => {
  assert.equal(canUsePasswordChange(["password"]), true);
  assert.equal(canUsePasswordChange(["google.com", "password"]), true);
  assert.equal(canUsePasswordChange(["google.com"]), false);
  assert.equal(canUsePasswordChange([]), false);
});

test("resolvePostAuthDestination mengarahkan Google baru, belum terverifikasi, dan menolak open/cross-role redirect", () => {
  assert.equal(
    resolvePostAuthDestination({ hasUserDoc: false, emailVerified: true }),
    "/lengkapi-profil",
  );
  assert.equal(
    resolvePostAuthDestination({ hasUserDoc: false, emailVerified: true, preferredRole: "student" }),
    "/lengkapi-profil?role=student",
  );
  assert.equal(
    resolvePostAuthDestination({ hasUserDoc: true, role: "umkm", emailVerified: false, nextUrl: "/dashboard/umkm" }),
    "/verifikasi-email",
  );
  assert.equal(
    resolvePostAuthDestination({
      hasUserDoc: true,
      role: "student",
      emailVerified: true,
      nextUrl: "/dashboard/mahasiswa/layanan",
    }),
    "/dashboard/mahasiswa/layanan",
  );
  // Cegah cross-role & open redirect
  assert.equal(
    resolvePostAuthDestination({
      hasUserDoc: true,
      role: "student",
      emailVerified: true,
      nextUrl: "/dashboard/admin/komisi",
    }),
    "/dashboard/mahasiswa",
  );
  assert.equal(
    resolvePostAuthDestination({
      hasUserDoc: true,
      role: "umkm",
      emailVerified: true,
      nextUrl: "//evil.example/phish",
    }),
    "/dashboard/umkm",
  );
  assert.equal(
    resolvePostAuthDestination({
      hasUserDoc: true,
      role: "admin",
      emailVerified: false,
      nextUrl: "/dashboard/admin/komisi",
    }),
    "/dashboard/admin/komisi",
  );
});

test("completeGoogleProfileSchema menolak eskalasi role=admin, menolak tanpa persetujuan Syarat & Privasi, dan memvalidasi data wajib UMKM & Mahasiswa", () => {
  const adminAttempt = validate(completeGoogleProfileSchema, {
    role: "admin",
    acceptedTerms: true,
    city: "Makassar",
    province: "Sulawesi Selatan",
  });
  assert.equal(adminAttempt.ok, false);

  const noConsentStudent = validate(completeGoogleProfileSchema, {
    role: "student",
    acceptedTerms: false,
    fullName: "Nadia Putri",
    university: "Universitas Indonesia",
    faculty: "Ilmu Komputer",
    major: "Sistem Informasi",
    skills: ["Desain Grafis"],
    city: "Depok",
    province: "Jawa Barat",
  });
  assert.equal(noConsentStudent.ok, false);

  const validStudent = validate(completeGoogleProfileSchema, {
    role: "student",
    acceptedTerms: true,
    fullName: "Nadia Putri",
    university: "Universitas Indonesia",
    faculty: "Ilmu Komputer",
    major: "Sistem Informasi",
    skills: ["Desain Grafis", "UI/UX"],
    city: "Depok",
    province: "Jawa Barat",
  });
  assert.equal(validStudent.ok, true);

  const invalidStudentNoSkills = validate(completeGoogleProfileSchema, {
    role: "student",
    acceptedTerms: true,
    fullName: "Nadia Putri",
    university: "Universitas Indonesia",
    major: "Sistem Informasi",
    skills: [],
    city: "Depok",
    province: "Jawa Barat",
  });
  assert.equal(invalidStudentNoSkills.ok, false);

  const validUmkm = validate(completeGoogleProfileSchema, {
    role: "umkm",
    acceptedTerms: true,
    ownerName: "Budi Santoso",
    businessName: "Kopi Nusantara",
    businessType: "Kuliner & Minuman",
    description: "Kedai kopi lokal yang melayani pesanan harian dan kemasan biji kopi.",
    city: "Bandung",
    province: "Jawa Barat",
  });
  assert.equal(validUmkm.ok, true);
});

test("errorMessage memetakan error Google Sign-In ke pesan Bahasa Indonesia yang jelas", () => {
  const popupClosed = Object.assign(new Error("raw"), { code: "auth/popup-closed-by-user" });
  const popupBlocked = Object.assign(new Error("raw"), { code: "auth/popup-blocked" });
  const diffCred = Object.assign(new Error("raw"), { code: "auth/account-exists-with-different-credential" });
  const unauthDomain = Object.assign(new Error("raw"), { code: "auth/unauthorized-domain" });

  assert.match(errorMessage(popupClosed), /Jendela login Google ditutup/i);
  assert.match(errorMessage(popupBlocked), /Popup login Google diblokir/i);
  assert.match(errorMessage(diffCred), /Email & Kata Sandi/i);
  assert.match(errorMessage(unauthDomain), /Authorized Domains/i);
});
