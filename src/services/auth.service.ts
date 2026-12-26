"use client";

import { authAdapter, repo } from "@/data";
import type { AuthSessionProfile } from "@/data/types";
import { COLLECTIONS } from "@/lib/collections";
import { PRIVACY_VERSION, TERMS_VERSION } from "@/lib/legal";
import { isSafeHttpsUrl, nowISO } from "@/lib/utils";
import {
  changePasswordSchema,
  completeGoogleProfileSchema,
  loginSchema,
  registerSchema,
  validate,
} from "@/lib/validators";
import type { AppUser, StudentProfile, UmkmProfile } from "@/types";

export interface AuthBundle {
  user: AppUser | null;
  studentProfile: StudentProfile | null;
  umkmProfile: UmkmProfile | null;
}

export async function getCurrentUserBundle(uid: string): Promise<AuthBundle> {
  const user = await repo.get<AppUser>(COLLECTIONS.users, uid);
  if (!user) return { user: null, studentProfile: null, umkmProfile: null };
  if (user.role === "student") {
    const studentProfile = await repo.get<StudentProfile>(COLLECTIONS.studentProfiles, uid);
    return { user, studentProfile, umkmProfile: null };
  }
  if (user.role === "umkm") {
    const umkmProfile = await repo.get<UmkmProfile>(COLLECTIONS.umkmProfiles, uid);
    return { user, studentProfile: null, umkmProfile };
  }
  return { user, studentProfile: null, umkmProfile: null };
}

export interface RegisterUserInput {
  displayName: string;
  email: string;
  role: "umkm" | "student";
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
  // Mahasiswa
  university?: string;
  faculty?: string;
  major?: string;
  skills?: string[];
  // UMKM
  ownerName?: string;
  businessName?: string;
  businessType?: string;
  description?: string;
  // Lokasi nasional
  city?: string;
  province?: string;
}

export interface RegisterUserResult {
  user: AppUser;
  emailVerified: boolean;
  verificationEmailSent: boolean;
}

export async function registerUser(input: RegisterUserInput): Promise<RegisterUserResult> {
  const v = validate(registerSchema, input);
  if (!v.ok) throw new Error(v.message);

  const uid = await authAdapter.signUp(v.data.email, v.data.password);
  const now = nowISO();

  const resolvedDisplayName =
    v.data.role === "umkm" ? (v.data.businessName?.trim() || v.data.displayName) : v.data.displayName;

  const userDoc: AppUser = {
    id: uid,
    email: v.data.email.toLowerCase(),
    displayName: resolvedDisplayName,
    role: v.data.role,
    status: "active",
    photoURL: null,
    termsAcceptedAt: now,
    termsVersion: TERMS_VERSION,
    privacyVersion: PRIVACY_VERSION,
    createdAt: now,
    updatedAt: now,
  };

  if (v.data.role === "student") {
    const profile: StudentProfile = {
      id: uid,
      userId: uid,
      fullName: v.data.displayName,
      university: v.data.university?.trim() ?? "",
      faculty: v.data.faculty?.trim() ?? "",
      major: v.data.major?.trim() ?? "",
      semester: null,
      city: v.data.city?.trim() ?? "",
      province: v.data.province?.trim() ?? "",
      bio: "",
      skills: v.data.skills ?? [],
      photoURL: null,
      verificationStatus: "unverified",
      verificationNote: null,
      verificationRequestedAt: null,
      verifiedAt: null,
      verifiedBy: null,
      createdAt: now,
      updatedAt: now,
    };
    await repo.batch([
      { type: "set", col: COLLECTIONS.users, id: uid, data: userDoc },
      { type: "set", col: COLLECTIONS.studentProfiles, id: uid, data: profile },
    ]);
  } else {
    const profile: UmkmProfile = {
      id: uid,
      userId: uid,
      businessName: v.data.businessName?.trim() || v.data.displayName,
      ownerName: v.data.ownerName?.trim() || v.data.displayName,
      businessType: v.data.businessType?.trim() ?? "",
      description: v.data.description?.trim() ?? "",
      address: "",
      city: v.data.city?.trim() ?? "",
      province: v.data.province?.trim() ?? "",
      phone: "",
      logoUrl: null,
      createdAt: now,
      updatedAt: now,
    };
    await repo.batch([
      { type: "set", col: COLLECTIONS.users, id: uid, data: userDoc },
      { type: "set", col: COLLECTIONS.umkmProfiles, id: uid, data: profile },
    ]);
  }

  let verificationEmailSent = false;
  try {
    await authAdapter.sendEmailVerification();
    verificationEmailSent = true;
  } catch {
    // Tetap arahkan pengguna ke /verifikasi-email agar bisa klik "Kirim Ulang"
    verificationEmailSent = false;
  }

  return {
    user: userDoc,
    emailVerified: authAdapter.isEmailVerified(),
    verificationEmailSent,
  };
}

export interface LoginUserResult {
  user: AppUser;
  emailVerified: boolean;
}

export async function loginUser(input: { email: string; password: string }): Promise<LoginUserResult> {
  const v = validate(loginSchema, input);
  if (!v.ok) throw new Error(v.message);

  const uid = await authAdapter.signIn(v.data.email, v.data.password);
  const user = await repo.get<AppUser>(COLLECTIONS.users, uid);
  if (!user) {
    await authAdapter.signOut();
    throw new Error("Profil akun belum terdaftar di database. Hubungi administrator.");
  }
  if (user.status === "suspended") {
    await authAdapter.signOut();
    throw new Error("Akun Anda sedang ditangguhkan oleh administrator.");
  }
  return { user, emailVerified: authAdapter.isEmailVerified() };
}

export type GoogleLoginResult =
  | { status: "authenticated"; user: AppUser; emailVerified: boolean }
  | { status: "needs_profile"; authProfile: AuthSessionProfile };

export async function loginWithGoogle(): Promise<GoogleLoginResult> {
  const authProfile = await authAdapter.signInWithGoogle();
  if (!authProfile.email) {
    await authAdapter.signOut();
    throw new Error("Akun Google tidak menyertakan alamat email yang valid.");
  }

  const existing = await repo.get<AppUser>(COLLECTIONS.users, authProfile.uid);
  if (existing) {
    if (existing.status === "suspended") {
      await authAdapter.signOut();
      throw new Error("Akun Anda sedang ditangguhkan oleh administrator.");
    }
    return {
      status: "authenticated",
      user: existing,
      emailVerified: authProfile.emailVerified,
    };
  }

  return {
    status: "needs_profile",
    authProfile,
  };
}

export interface CompleteOAuthProfileInput {
  role: "umkm" | "student";
  acceptedTerms: boolean;
  fullName?: string;
  university?: string;
  faculty?: string;
  major?: string;
  skills?: string[];
  ownerName?: string;
  businessName?: string;
  businessType?: string;
  description?: string;
  city: string;
  province: string;
}

export async function completeOAuthProfile(input: CompleteOAuthProfileInput): Promise<AppUser> {
  const authProfile = authAdapter.getCurrentAuthProfile();
  if (!authProfile || !authProfile.uid || !authProfile.email) {
    throw new Error("Sesi Google tidak ditemukan. Silakan masuk dengan Google kembali.");
  }

  const existing = await repo.get<AppUser>(COLLECTIONS.users, authProfile.uid);
  if (existing) {
    if (existing.status === "suspended") {
      await authAdapter.signOut();
      throw new Error("Akun Anda sedang ditangguhkan oleh administrator.");
    }
    return existing;
  }

  const v = validate(completeGoogleProfileSchema, input);
  if (!v.ok) throw new Error(v.message);

  const now = nowISO();
  const safePhoto = isSafeHttpsUrl(authProfile.photoURL) ? authProfile.photoURL : null;
  const resolvedDisplayName =
    v.data.role === "umkm"
      ? (v.data.businessName?.trim() || authProfile.displayName || authProfile.email)
      : (v.data.fullName?.trim() || authProfile.displayName || authProfile.email);

  const userDoc: AppUser = {
    id: authProfile.uid,
    email: authProfile.email.toLowerCase(),
    displayName: resolvedDisplayName,
    role: v.data.role,
    status: "active",
    photoURL: safePhoto,
    termsAcceptedAt: now,
    termsVersion: TERMS_VERSION,
    privacyVersion: PRIVACY_VERSION,
    createdAt: now,
    updatedAt: now,
  };

  if (v.data.role === "student") {
    const profile: StudentProfile = {
      id: authProfile.uid,
      userId: authProfile.uid,
      fullName: v.data.fullName?.trim() || resolvedDisplayName,
      university: v.data.university?.trim() ?? "",
      faculty: v.data.faculty?.trim() ?? "",
      major: v.data.major?.trim() ?? "",
      semester: null,
      city: v.data.city.trim(),
      province: v.data.province.trim(),
      bio: "",
      skills: v.data.skills ?? [],
      photoURL: safePhoto,
      verificationStatus: "unverified",
      verificationNote: null,
      verificationRequestedAt: null,
      verifiedAt: null,
      verifiedBy: null,
      createdAt: now,
      updatedAt: now,
    };
    await repo.batch([
      { type: "set", col: COLLECTIONS.users, id: authProfile.uid, data: userDoc },
      { type: "set", col: COLLECTIONS.studentProfiles, id: authProfile.uid, data: profile },
    ]);
  } else {
    const profile: UmkmProfile = {
      id: authProfile.uid,
      userId: authProfile.uid,
      businessName: v.data.businessName?.trim() || resolvedDisplayName,
      ownerName: v.data.ownerName?.trim() || authProfile.displayName || resolvedDisplayName,
      businessType: v.data.businessType?.trim() ?? "",
      description: v.data.description?.trim() ?? "",
      address: "",
      city: v.data.city.trim(),
      province: v.data.province.trim(),
      phone: "",
      logoUrl: null,
      createdAt: now,
      updatedAt: now,
    };
    await repo.batch([
      { type: "set", col: COLLECTIONS.users, id: authProfile.uid, data: userDoc },
      { type: "set", col: COLLECTIONS.umkmProfiles, id: authProfile.uid, data: profile },
    ]);
  }

  return userDoc;
}

export async function resendVerificationEmail(): Promise<void> {
  await authAdapter.sendEmailVerification();
}

export async function checkEmailVerificationStatus(): Promise<AuthSessionProfile | null> {
  return authAdapter.reloadUser();
}

export async function logoutUser(): Promise<void> {
  await authAdapter.signOut();
}

export async function updateDisplayName(uid: string, displayName: string): Promise<void> {
  const clean = displayName.trim();
  if (clean.length < 3) throw new Error("Nama tampilan minimal 3 karakter.");
  await repo.update(COLLECTIONS.users, uid, { displayName: clean, updatedAt: nowISO() });
}

export async function changeUserPassword(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<void> {
  const v = validate(changePasswordSchema, input);
  if (!v.ok) throw new Error(v.message);
  await authAdapter.changePassword(v.data.currentPassword, v.data.newPassword);
}

export async function requestPasswordReset(email: string): Promise<void> {
  const trimmed = email.trim();
  if (!trimmed || !trimmed.includes("@")) throw new Error("Masukkan alamat email yang valid.");
  await authAdapter.sendPasswordReset(trimmed);
}
