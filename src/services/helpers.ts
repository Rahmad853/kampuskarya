import type { Repository } from "@/data/types";
import { COLLECTIONS } from "@/lib/collections";
import { nowISO } from "@/lib/utils";
import type {
  Actor,
  AdminLog,
  AppNotification,
  AppUser,
  OrderStatus,
  OrderStatusHistory,
  RatingSummary,
  Review,
  Role,
} from "@/types";

export class AuthorizationError extends Error {
  constructor(message = "Akses ditolak: Anda tidak memiliki izin untuk tindakan ini.") {
    super(message);
    this.name = "AuthorizationError";
  }
}

export function assertActiveUser(actor: AppUser | null | undefined): asserts actor is AppUser {
  if (!actor) throw new AuthorizationError("Silakan login terlebih dahulu.");
  if (actor.status !== "active") {
    throw new AuthorizationError("Akun Anda sedang ditangguhkan. Hubungi administrator.");
  }
}

export function assertRole(actor: AppUser | null | undefined, allowed: Role[]): asserts actor is AppUser {
  assertActiveUser(actor);
  if (!allowed.includes(actor.role)) {
    throw new AuthorizationError("Akses ditolak: peran akun Anda tidak diizinkan untuk aksi ini.");
  }
}

export function makeNotification(
  repo: Repository,
  params: { userId: string; title: string; message: string; link?: string | null; createdBy: string },
): AppNotification {
  const now = nowISO();
  return {
    id: repo.newId(COLLECTIONS.notifications),
    userId: params.userId,
    title: params.title,
    message: params.message,
    link: params.link ?? null,
    read: false,
    createdBy: params.createdBy,
    createdAt: now,
    updatedAt: now,
  };
}

export function makeAdminLog(
  repo: Repository,
  admin: AppUser,
  params: { action: string; targetType: string; targetId: string; details: string },
): AdminLog {
  const now = nowISO();
  return {
    id: repo.newId(COLLECTIONS.adminLogs),
    adminId: admin.id,
    adminName: admin.displayName,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    details: params.details,
    createdAt: now,
    updatedAt: now,
  };
}

export function makeHistory(
  repo: Repository,
  params: {
    orderId: string;
    umkmId: string;
    studentId: string;
    fromStatus: OrderStatus | null;
    toStatus: OrderStatus;
    changedBy: string;
    changedByRole: Actor;
    changedByName: string;
    note: string;
  },
): OrderStatusHistory {
  const now = nowISO();
  return {
    id: repo.newId(COLLECTIONS.orderStatusHistory),
    orderId: params.orderId,
    umkmId: params.umkmId,
    studentId: params.studentId,
    fromStatus: params.fromStatus,
    toStatus: params.toStatus,
    changedBy: params.changedBy,
    changedByRole: params.changedByRole,
    changedByName: params.changedByName,
    note: params.note,
    createdAt: now,
    updatedAt: now,
  };
}

export function computeRatingSummary(reviews: Review[]): RatingSummary {
  const published = reviews.filter((r) => r.status === "published");
  if (published.length === 0) return { average: 0, count: 0 };
  const total = published.reduce((acc, r) => acc + r.rating, 0);
  return {
    average: Number((total / published.length).toFixed(1)),
    count: published.length,
  };
}

export function computeRatingMapByField(
  reviews: Review[],
  field: "serviceId" | "studentId",
): Record<string, RatingSummary> {
  const grouped: Record<string, Review[]> = {};
  for (const rev of reviews) {
    if (rev.status !== "published") continue;
    const key = rev[field];
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(rev);
  }
  const map: Record<string, RatingSummary> = {};
  for (const [key, list] of Object.entries(grouped)) {
    map[key] = computeRatingSummary(list);
  }
  return map;
}
