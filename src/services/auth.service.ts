"use client";

import { authAdapter, repo } from "@/data";
import { COLLECTIONS } from "@/lib/collections";
import { nowISO } from "@/lib/utils";
import { changePasswordSchema, loginSchema, registerSchema, validate } from "@/lib/validators";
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

export async function registerUser(input: {
  displayName: string;
  email: string;
  role: "umkm" | "student";
  password: string;
  confirmPassword: string;
}): Promise<AppUser> {
  const v = validate(registerSchema, input);
  if (!v.ok) throw new Error(v.message);

  const uid = await authAdapter.signUp(v.data.email, v.data.password);
  const now = nowISO();

  const userDoc: AppUser = {
    id: uid,
    email: v.data.email.toLowerCase(),
    displayName: v.data.displayName,
    role: v.data.role,
    status: "active",
    photoURL: null,
    createdAt: now,
    updatedAt: now,
  };

  if (v.data.role === "student") {
    const profile: StudentProfile = {
      id: uid,
      userId: uid,
      fullName: v.data.displayName,
      nim: "",
      university: "UIN Alauddin Makassar",
      faculty: "",
      major: "",
      semester: null,
      city: "Makassar",
      bio: "",
      skills: [],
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
      businessName: v.data.displayName,
      ownerName: v.data.displayName,
      businessType: "",
      description: "",
      address: "",
      city: "Makassar",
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

  return userDoc;
}

export async function loginUser(input: { email: string; password: string }): Promise<AppUser> {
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
  return user;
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
