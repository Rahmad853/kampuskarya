import { getRepo } from "@/data/runtime";
import { COLLECTIONS } from "@/lib/collections";
import { nowISO, sortByDateDesc } from "@/lib/utils";
import { portfolioSchema, serviceSchema, validate } from "@/lib/validators";
import type { AppUser, Portfolio, Service, ServicePackage, StudentProfile } from "@/types";
import { assertRole, AuthorizationError } from "./helpers";

/* ==================== PORTOFOLIO ==================== */

export async function listMyPortfolios(actor: AppUser): Promise<Portfolio[]> {
  assertRole(actor, ["student"]);
  const items = await getRepo().list<Portfolio>(COLLECTIONS.portfolios, {
    where: [["studentId", "==", actor.id]],
  });
  return sortByDateDesc(items);
}

export async function savePortfolio(
  actor: AppUser,
  input: {
    id?: string;
    title: string;
    categoryId: string;
    description: string;
    imageUrls: string[];
    projectYear?: number | null;
  },
): Promise<Portfolio> {
  assertRole(actor, ["student"]);
  const v = validate(portfolioSchema, input);
  if (!v.ok) throw new Error(v.message);

  const r = getRepo();
  const now = nowISO();

  if (input.id) {
    const existing = await r.get<Portfolio>(COLLECTIONS.portfolios, input.id);
    if (!existing) throw new Error("Portofolio tidak ditemukan.");
    if (existing.studentId !== actor.id) throw new AuthorizationError("Anda bukan pemilik portofolio ini.");
    const updated: Portfolio = {
      ...existing,
      title: v.data.title,
      categoryId: v.data.categoryId,
      description: v.data.description,
      imageUrls: v.data.imageUrls,
      projectYear: v.data.projectYear ?? null,
      updatedAt: now,
    };
    await r.set(COLLECTIONS.portfolios, existing.id, updated);
    return updated;
  }

  const id = r.newId(COLLECTIONS.portfolios);
  const created: Portfolio = {
    id,
    studentId: actor.id,
    title: v.data.title,
    categoryId: v.data.categoryId,
    description: v.data.description,
    imageUrls: v.data.imageUrls,
    projectYear: v.data.projectYear ?? null,
    createdAt: now,
    updatedAt: now,
  };
  await r.set(COLLECTIONS.portfolios, id, created);
  return created;
}

export async function deletePortfolio(actor: AppUser, portfolioId: string): Promise<void> {
  assertRole(actor, ["student"]);
  const r = getRepo();
  const existing = await r.get<Portfolio>(COLLECTIONS.portfolios, portfolioId);
  if (!existing) throw new Error("Portofolio tidak ditemukan.");
  if (existing.studentId !== actor.id) throw new AuthorizationError("Anda bukan pemilik portofolio ini.");
  await r.remove(COLLECTIONS.portfolios, portfolioId);
}

/* ==================== LAYANAN & PAKET ==================== */

export async function listMyServices(actor: AppUser): Promise<Service[]> {
  assertRole(actor, ["student"]);
  const items = await getRepo().list<Service>(COLLECTIONS.services, {
    where: [["studentId", "==", actor.id]],
  });
  return sortByDateDesc(items);
}

export async function saveService(
  actor: AppUser,
  input: {
    id?: string;
    title: string;
    categoryId: string;
    description: string;
    thumbnailUrl: string;
    galleryUrls: string[];
    packages: ServicePackage[];
    tags: string[];
  },
): Promise<Service> {
  assertRole(actor, ["student"]);
  const v = validate(serviceSchema, input);
  if (!v.ok) throw new Error(v.message);

  const r = getRepo();
  const profile = await r.get<StudentProfile>(COLLECTIONS.studentProfiles, actor.id);
  if (!profile || profile.verificationStatus !== "verified") {
    throw new AuthorizationError(
      "Akun mahasiswa Anda harus diverifikasi oleh Admin terlebih dahulu sebelum dapat menerbitkan layanan.",
    );
  }
  const now = nowISO();

  if (input.id) {
    const existing = await r.get<Service>(COLLECTIONS.services, input.id);
    if (!existing) throw new Error("Layanan tidak ditemukan.");
    if (existing.studentId !== actor.id) throw new AuthorizationError("Anda bukan pemilik layanan ini.");
    const updated: Service = {
      ...existing,
      title: v.data.title,
      categoryId: v.data.categoryId,
      description: v.data.description,
      thumbnailUrl: v.data.thumbnailUrl,
      galleryUrls: v.data.galleryUrls.length > 0 ? v.data.galleryUrls : [v.data.thumbnailUrl],
      packages: v.data.packages,
      tags: v.data.tags,
      updatedAt: now,
    };
    await r.set(COLLECTIONS.services, existing.id, updated);
    return updated;
  }

  const id = r.newId(COLLECTIONS.services);
  const created: Service = {
    id,
    studentId: actor.id,
    title: v.data.title,
    categoryId: v.data.categoryId,
    description: v.data.description,
    thumbnailUrl: v.data.thumbnailUrl,
    galleryUrls: v.data.galleryUrls.length > 0 ? v.data.galleryUrls : [v.data.thumbnailUrl],
    packages: v.data.packages,
    tags: v.data.tags,
    status: "active",
    moderationNote: null,
    createdAt: now,
    updatedAt: now,
  };
  await r.set(COLLECTIONS.services, id, created);
  return created;
}

export async function toggleServiceStatus(actor: AppUser, serviceId: string): Promise<Service> {
  assertRole(actor, ["student"]);
  const r = getRepo();
  const existing = await r.get<Service>(COLLECTIONS.services, serviceId);
  if (!existing) throw new Error("Layanan tidak ditemukan.");
  if (existing.studentId !== actor.id) throw new AuthorizationError("Anda bukan pemilik layanan ini.");
  if (existing.status === "suspended") {
    throw new Error("Layanan ditangguhkan oleh Admin dan tidak dapat diaktifkan sendiri.");
  }
  const nextStatus = existing.status === "active" ? "inactive" : "active";
  if (nextStatus === "active") {
    const profile = await r.get<StudentProfile>(COLLECTIONS.studentProfiles, actor.id);
    if (!profile || profile.verificationStatus !== "verified") {
      throw new AuthorizationError(
        "Akun mahasiswa Anda harus diverifikasi oleh Admin sebelum mengaktifkan layanan.",
      );
    }
  }
  const now = nowISO();
  await r.update(COLLECTIONS.services, serviceId, { status: nextStatus, updatedAt: now });
  return { ...existing, status: nextStatus, updatedAt: now };
}

export async function deleteService(actor: AppUser, serviceId: string): Promise<void> {
  assertRole(actor, ["student"]);
  const r = getRepo();
  const existing = await r.get<Service>(COLLECTIONS.services, serviceId);
  if (!existing) throw new Error("Layanan tidak ditemukan.");
  if (existing.studentId !== actor.id) throw new AuthorizationError("Anda bukan pemilik layanan ini.");
  await r.remove(COLLECTIONS.services, serviceId);
}
