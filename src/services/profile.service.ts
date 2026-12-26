import { getRepo } from "@/data/runtime";
import { apiRequest, shouldUseServerApi } from "@/lib/api-client";
import { COLLECTIONS } from "@/lib/collections";
import { nowISO } from "@/lib/utils";
import { studentProfileSchema, umkmProfileSchema, validate } from "@/lib/validators";
import type { AppUser, StudentProfile, UmkmProfile } from "@/types";
import { assertRole, makeNotification } from "./helpers";

export async function getUmkmProfile(uid: string): Promise<UmkmProfile | null> {
  return getRepo().get<UmkmProfile>(COLLECTIONS.umkmProfiles, uid);
}

export async function saveUmkmProfile(
  actor: AppUser,
  input: Omit<UmkmProfile, "id" | "userId" | "createdAt" | "updatedAt" | "isDemo">,
): Promise<UmkmProfile> {
  assertRole(actor, ["umkm"]);
  const v = validate(umkmProfileSchema, input);
  if (!v.ok) throw new Error(v.message);

  const r = getRepo();
  const existing = await r.get<UmkmProfile>(COLLECTIONS.umkmProfiles, actor.id);
  const now = nowISO();
  const doc: UmkmProfile = {
    id: actor.id,
    userId: actor.id,
    businessName: v.data.businessName,
    ownerName: v.data.ownerName,
    businessType: v.data.businessType,
    description: v.data.description,
    address: v.data.address,
    city: v.data.city,
    province: v.data.province,
    phone: v.data.phone,
    logoUrl: v.data.logoUrl ?? existing?.logoUrl ?? null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  await r.batch([
    { type: "set", col: COLLECTIONS.umkmProfiles, id: actor.id, data: doc },
    {
      type: "update",
      col: COLLECTIONS.users,
      id: actor.id,
      data: { displayName: v.data.businessName, photoURL: doc.logoUrl ?? null, updatedAt: now },
    },
  ]);

  return doc;
}

export async function getStudentProfile(uid: string): Promise<StudentProfile | null> {
  return getRepo().get<StudentProfile>(COLLECTIONS.studentProfiles, uid);
}

export async function saveStudentProfile(
  actor: AppUser,
  input: {
    fullName: string;
    university: string;
    faculty?: string;
    major: string;
    semester?: number | null;
    city: string;
    province: string;
    bio: string;
    skills: string[];
    photoURL?: string | null;
  },
): Promise<StudentProfile> {
  assertRole(actor, ["student"]);
  const v = validate(studentProfileSchema, input);
  if (!v.ok) throw new Error(v.message);

  const r = getRepo();
  const existing = await r.get<StudentProfile>(COLLECTIONS.studentProfiles, actor.id);
  const now = nowISO();

  if (
    existing &&
    (existing.verificationStatus === "verified" || existing.verificationStatus === "pending") &&
    (v.data.fullName !== existing.fullName || v.data.university !== existing.university)
  ) {
    throw new Error(
      "Nama lengkap dan asal perguruan tinggi dikunci saat verifikasi KTM sedang diproses atau sudah terverifikasi. Hubungi Admin jika perlu koreksi.",
    );
  }

  const doc: StudentProfile = {
    id: actor.id,
    userId: actor.id,
    fullName: v.data.fullName,
    university: v.data.university,
    faculty: v.data.faculty,
    major: v.data.major,
    semester: v.data.semester ?? null,
    city: v.data.city,
    province: v.data.province,
    bio: v.data.bio,
    skills: v.data.skills,
    photoURL: v.data.photoURL ?? existing?.photoURL ?? null,
    // Status verifikasi hanya bisa diubah oleh Admin
    verificationStatus: existing?.verificationStatus ?? "unverified",
    verificationNote: existing?.verificationNote ?? null,
    verificationRequestedAt: existing?.verificationRequestedAt ?? null,
    verifiedAt: existing?.verifiedAt ?? null,
    verifiedBy: existing?.verifiedBy ?? null,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  await r.batch([
    { type: "set", col: COLLECTIONS.studentProfiles, id: actor.id, data: doc },
    {
      type: "update",
      col: COLLECTIONS.users,
      id: actor.id,
      data: { displayName: v.data.fullName, photoURL: doc.photoURL ?? null, updatedAt: now },
    },
  ]);

  return doc;
}

export async function submitStudentVerification(actor: AppUser, studentCardUrl: string): Promise<void> {
  assertRole(actor, ["student"]);
  if (!studentCardUrl.trim()) throw new Error("Unggah foto KTM atau bukti mahasiswa terlebih dahulu.");

  if (shouldUseServerApi()) {
    await apiRequest("/api/student/verification", {
      method: "POST",
      body: { studentCardUrl: studentCardUrl.trim() },
    });
    return;
  }

  const r = getRepo();
  const profile = await r.get<StudentProfile>(COLLECTIONS.studentProfiles, actor.id);
  if (!profile) throw new Error("Lengkapi profil mahasiswa terlebih dahulu.");
  if (!profile.university || !profile.major) {
    throw new Error("Lengkapi perguruan tinggi dan program studi sebelum mengajukan verifikasi.");
  }
  if (profile.verificationStatus === "verified") {
    throw new Error("Profil mahasiswa Anda sudah terverifikasi.");
  }

  const now = nowISO();
  let admins: AppUser[] = [];
  try {
    admins = await r.list<AppUser>(COLLECTIONS.users, { where: [["role", "==", "admin"]] });
  } catch {
    // Di mode Firestore live, non-admin tidak dapat membaca koleksi users (PII); admin melihat antrean langsung di dashboard.
    admins = [];
  }
  const ops = [
    {
      type: "update" as const,
      col: COLLECTIONS.users,
      id: actor.id,
      data: { studentCardUrl, updatedAt: now },
    },
    {
      type: "update" as const,
      col: COLLECTIONS.studentProfiles,
      id: actor.id,
      data: {
        verificationStatus: "pending",
        verificationNote: null,
        verificationRequestedAt: now,
        updatedAt: now,
      },
    },
    ...admins.map((adm) => {
      const notif = makeNotification(r, {
        userId: adm.id,
        title: "Pengajuan Verifikasi Mahasiswa",
        message: `${profile.fullName} (${profile.university}) mengajukan verifikasi profil.`,
        link: "/dashboard/admin/verifikasi",
        createdBy: actor.id,
      });
      return { type: "set" as const, col: COLLECTIONS.notifications, id: notif.id, data: notif };
    }),
  ];

  await r.batch(ops);
}
