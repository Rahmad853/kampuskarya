import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import type { Firestore } from "firebase-admin/firestore";
import { COLLECTIONS } from "@/lib/collections";
import {
  buildCommissionReport,
  buildOrderCommissionSnapshot,
  calculateCommission,
  CommissionValidationError,
  DEFAULT_GLOBAL_COMMISSION_RULE,
  makeCommissionRuleId,
  pickRuleSnapshot,
  resolveApplicableRule,
  resolveOrderCommission,
  type CommissionReportResponse,
  type CommissionReportRow,
  type CommissionRuleSpec,
} from "@/lib/commission";
import { assertTransition, TransitionError } from "@/lib/order-status";
import { generateOrderCode, isSafeAttachmentUrl, isValidEntityId, nowISO, sortByDateDesc } from "@/lib/utils";
import {
  commissionRefundSchema,
  commissionRuleInputSchema,
  commissionSimulateSchema,
  orderBriefSchema,
  validate,
} from "@/lib/validators";
import type {
  AdminLog,
  AppNotification,
  Category,
  CommissionAdjustment,
  CommissionEntry,
  CommissionRule,
  CommissionRuleHistory,
  Order,
  OrderBrief,
  OrderStatusHistory,
  Service,
  StudentProfile,
  UmkmProfile,
} from "@/types";
import { authenticateRequest, HttpAuthError, type AuthenticatedActor } from "./auth";
import { getAdminDb, ServerConfigError } from "./firebase-admin";
import { createMemoryRateLimiter, getClientIp, type RateLimiter } from "./rate-limit";

export class HttpAppError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, message: string, code = "APP_ERROR") {
    super(message);
    this.name = "HttpAppError";
    this.status = status;
    this.code = code;
  }
}

export interface CommissionServerStore {
  listRules(): Promise<CommissionRule[]>;
  getRule(id: string): Promise<CommissionRule | null>;
  saveRuleWithAudit(rule: CommissionRule, history: CommissionRuleHistory, log: AdminLog): Promise<void>;
  deleteRuleWithAudit(ruleId: string, history: CommissionRuleHistory, log: AdminLog): Promise<void>;
  listRuleHistories(): Promise<CommissionRuleHistory[]>;
  getCategory(id: string): Promise<Category | null>;
  listCategories(): Promise<Category[]>;
  getService(id: string): Promise<Service | null>;
  getStudentProfile(uid: string): Promise<StudentProfile | null>;
  listStudentProfiles(): Promise<StudentProfile[]>;
  getUmkmProfile(uid: string): Promise<UmkmProfile | null>;
  getOrder(id: string): Promise<Order | null>;
  listOrders(): Promise<Order[]>;
  listEntries(): Promise<CommissionEntry[]>;
  listAdjustments(orderId?: string): Promise<CommissionAdjustment[]>;
  createOrderAtomic(args: {
    order: Order;
    brief: OrderBrief;
    history: OrderStatusHistory;
    notification: AppNotification;
  }): Promise<void>;
  completeOrderAtomic(args: {
    orderId: string;
    actor: AuthenticatedActor;
    note: string;
    now: string;
    newId: () => string;
  }): Promise<{ order: Order; entry: CommissionEntry }>;
  cancelOrderAtomic(args: {
    orderId: string;
    actor: AuthenticatedActor;
    reason: string;
    now: string;
    newId: () => string;
  }): Promise<Order>;
  rejectOrderAtomic(args: {
    orderId: string;
    actor: AuthenticatedActor;
    reason: string;
    now: string;
    newId: () => string;
  }): Promise<Order>;
  recordRefundCorrectionAtomic(args: {
    orderId: string;
    actor: AuthenticatedActor;
    reason: string;
    now: string;
    newId: () => string;
  }): Promise<{ order: Order; adjustment: CommissionAdjustment }>;
}

export interface CommissionHandlerDeps {
  authenticate: (request: Request) => Promise<AuthenticatedActor>;
  getStore: () => CommissionServerStore;
  rateLimiter: RateLimiter;
  now: () => string;
  newId: () => string;
}

function stripUndefined<T extends object>(obj: T): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

function makeHistoryDoc(
  newId: () => string,
  now: string,
  input: Omit<OrderStatusHistory, "id" | "createdAt" | "updatedAt">,
): OrderStatusHistory {
  return { id: newId(), ...input, createdAt: now, updatedAt: now };
}

function makeNotifDoc(
  newId: () => string,
  now: string,
  input: Omit<AppNotification, "id" | "read" | "createdAt" | "updatedAt">,
): AppNotification {
  return { id: newId(), ...input, read: false, createdAt: now, updatedAt: now };
}

function makeAdminLogDoc(
  newId: () => string,
  now: string,
  actor: AuthenticatedActor,
  input: Pick<AdminLog, "action" | "targetType" | "targetId" | "details">,
): AdminLog {
  return {
    id: newId(),
    adminId: actor.uid,
    adminName: actor.displayName,
    ...input,
    createdAt: now,
    updatedAt: now,
  };
}

export function createFirestoreCommissionStore(getDb: () => Firestore = getAdminDb): CommissionServerStore {
  return {
    async listRules() {
      const snap = await getDb().collection(COLLECTIONS.commissionRules).get();
      return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as CommissionRule);
    },
    async getRule(id) {
      const snap = await getDb().collection(COLLECTIONS.commissionRules).doc(id).get();
      return snap.exists ? ({ ...snap.data(), id: snap.id } as CommissionRule) : null;
    },
    async saveRuleWithAudit(rule, history, log) {
      const db = getDb();
      const batch = db.batch();
      batch.set(db.collection(COLLECTIONS.commissionRules).doc(rule.id), stripUndefined(rule));
      batch.set(db.collection(COLLECTIONS.commissionRuleHistories).doc(history.id), stripUndefined(history));
      batch.set(db.collection(COLLECTIONS.adminLogs).doc(log.id), stripUndefined(log));
      await batch.commit();
    },
    async deleteRuleWithAudit(ruleId, history, log) {
      const db = getDb();
      const batch = db.batch();
      batch.delete(db.collection(COLLECTIONS.commissionRules).doc(ruleId));
      batch.set(db.collection(COLLECTIONS.commissionRuleHistories).doc(history.id), stripUndefined(history));
      batch.set(db.collection(COLLECTIONS.adminLogs).doc(log.id), stripUndefined(log));
      await batch.commit();
    },
    async listRuleHistories() {
      const snap = await getDb().collection(COLLECTIONS.commissionRuleHistories).get();
      return sortByDateDesc(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as CommissionRuleHistory));
    },
    async getCategory(id) {
      const snap = await getDb().collection(COLLECTIONS.categories).doc(id).get();
      return snap.exists ? ({ ...snap.data(), id: snap.id } as Category) : null;
    },
    async listCategories() {
      const snap = await getDb().collection(COLLECTIONS.categories).get();
      return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Category);
    },
    async getService(id) {
      const snap = await getDb().collection(COLLECTIONS.services).doc(id).get();
      return snap.exists ? ({ ...snap.data(), id: snap.id } as Service) : null;
    },
    async getStudentProfile(uid) {
      const snap = await getDb().collection(COLLECTIONS.studentProfiles).doc(uid).get();
      return snap.exists ? ({ ...snap.data(), id: snap.id } as StudentProfile) : null;
    },
    async listStudentProfiles() {
      const snap = await getDb().collection(COLLECTIONS.studentProfiles).get();
      return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as StudentProfile);
    },
    async getUmkmProfile(uid) {
      const snap = await getDb().collection(COLLECTIONS.umkmProfiles).doc(uid).get();
      return snap.exists ? ({ ...snap.data(), id: snap.id } as UmkmProfile) : null;
    },
    async getOrder(id) {
      const snap = await getDb().collection(COLLECTIONS.orders).doc(id).get();
      return snap.exists ? ({ ...snap.data(), id: snap.id } as Order) : null;
    },
    async listOrders() {
      const snap = await getDb().collection(COLLECTIONS.orders).get();
      return sortByDateDesc(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as Order));
    },
    async listEntries() {
      const snap = await getDb().collection(COLLECTIONS.commissionEntries).get();
      return sortByDateDesc(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as CommissionEntry));
    },
    async listAdjustments(orderId) {
      const col = getDb().collection(COLLECTIONS.commissionAdjustments);
      const snap = orderId ? await col.where("orderId", "==", orderId).get() : await col.get();
      return sortByDateDesc(snap.docs.map((d) => ({ ...d.data(), id: d.id }) as CommissionAdjustment));
    },
    async createOrderAtomic({ order, brief, history, notification }) {
      const db = getDb();
      const batch = db.batch();
      batch.set(db.collection(COLLECTIONS.orders).doc(order.id), stripUndefined(order));
      batch.set(db.collection(COLLECTIONS.orderBriefs).doc(brief.id), stripUndefined(brief));
      batch.set(db.collection(COLLECTIONS.orderStatusHistory).doc(history.id), stripUndefined(history));
      batch.set(db.collection(COLLECTIONS.notifications).doc(notification.id), stripUndefined(notification));
      await batch.commit();
    },
    async completeOrderAtomic({ orderId, actor, note, now, newId }) {
      const db = getDb();
      const orderRef = db.collection(COLLECTIONS.orders).doc(orderId);
      const entryRef = db.collection(COLLECTIONS.commissionEntries).doc(orderId);

      return db.runTransaction(async (tx) => {
        const [orderSnap, entrySnap] = await Promise.all([tx.get(orderRef), tx.get(entryRef)]);
        if (!orderSnap.exists) {
          throw new HttpAppError(404, "Pesanan tidak ditemukan.", "ORDER_NOT_FOUND");
        }
        const order = { ...orderSnap.data(), id: orderSnap.id } as Order;

        if (actor.role === "umkm" && order.umkmId !== actor.uid) {
          throw new HttpAppError(403, "Pesanan ini bukan milik Anda.", "FORBIDDEN");
        }
        if (actor.role !== "umkm" && actor.role !== "admin") {
          throw new HttpAppError(403, "Hanya UMKM pemesan atau Admin yang dapat mengonfirmasi pesanan selesai.", "FORBIDDEN");
        }
        if (order.status === "completed" || entrySnap.exists) {
          throw new HttpAppError(
            409,
            "Pesanan ini sudah dikonfirmasi selesai dan komisi telah dicatat sebelumnya.",
            "ALREADY_COMPLETED",
          );
        }

        assertTransition(order.status, "completed", actor.role);

        const resolved = resolveOrderCommission(order);
        const snapshot = resolved.snapshot ?? {
          grossAmount: resolved.grossAmount,
          ruleId: DEFAULT_GLOBAL_COMMISSION_RULE.id,
          ruleScope: "global",
          ruleTargetId: null,
          ruleTargetName: "Pesanan Lama (Komisi 0)",
          ruleEnabled: false,
          ruleType: "percentage",
          ruleValue: 0,
          minAmount: null,
          maxAmount: null,
          commissionAmount: 0,
          studentNetAmount: resolved.grossAmount,
          calculatedAt: now,
        };

        const finalNote =
          note.trim() ||
          (actor.role === "admin"
            ? "Pekerjaan dikonfirmasi selesai oleh Admin."
            : "Pekerjaan dikonfirmasi selesai oleh UMKM.");

        const patch: Partial<Order> = {
          status: "completed",
          completedAt: now,
          commissionStatus: "earned",
          commissionEarnedAt: now,
          lastStatusNote: finalNote,
          updatedAt: now,
        };

        const entry: CommissionEntry = {
          id: orderId,
          orderId,
          orderCode: order.code,
          studentId: order.studentId,
          studentName: order.studentName,
          umkmId: order.umkmId,
          umkmName: order.umkmName,
          categoryId: order.categoryId,
          serviceId: order.serviceId,
          serviceTitle: order.serviceTitle,
          grossAmount: snapshot.grossAmount,
          commissionAmount: snapshot.commissionAmount,
          studentNetAmount: snapshot.studentNetAmount,
          ruleSnapshot: snapshot,
          status: "earned",
          confirmedBy: actor.uid,
          confirmedByRole: actor.role,
          earnedAt: now,
          createdAt: now,
          updatedAt: now,
        };

        const history = makeHistoryDoc(newId, now, {
          orderId,
          umkmId: order.umkmId,
          studentId: order.studentId,
          fromStatus: order.status,
          toStatus: "completed",
          changedBy: actor.uid,
          changedByRole: actor.role,
          changedByName: actor.displayName,
          note: finalNote,
        });

        const notifStudent = makeNotifDoc(newId, now, {
          userId: order.studentId,
          title: "Pesanan Dikonfirmasi Selesai",
          message: `${actor.role === "admin" ? "Admin" : order.umkmName} mengonfirmasi pesanan ${order.code} telah selesai.`,
          link: `/dashboard/mahasiswa/pesanan/${orderId}`,
          createdBy: actor.uid,
        });

        tx.update(orderRef, stripUndefined(patch));
        tx.set(entryRef, stripUndefined(entry));
        tx.set(db.collection(COLLECTIONS.orderStatusHistory).doc(history.id), stripUndefined(history));
        tx.set(db.collection(COLLECTIONS.notifications).doc(notifStudent.id), stripUndefined(notifStudent));

        if (actor.role === "admin") {
          const notifUmkm = makeNotifDoc(newId, now, {
            userId: order.umkmId,
            title: "Pesanan Dikonfirmasi Selesai oleh Admin",
            message: `Admin mengonfirmasi pesanan ${order.code} telah selesai.`,
            link: `/dashboard/umkm/pesanan/${orderId}`,
            createdBy: actor.uid,
          });
          const log = makeAdminLogDoc(newId, now, actor, {
            action: "complete_order",
            targetType: "orders",
            targetId: orderId,
            details: `Mengonfirmasi selesai pesanan ${order.code} (komisi diperoleh: Rp${entry.commissionAmount.toLocaleString("id-ID")}).`,
          });
          tx.set(db.collection(COLLECTIONS.notifications).doc(notifUmkm.id), stripUndefined(notifUmkm));
          tx.set(db.collection(COLLECTIONS.adminLogs).doc(log.id), stripUndefined(log));
        }

        return { order: { ...order, ...patch }, entry };
      });
    },
    async cancelOrderAtomic({ orderId, actor, reason, now, newId }) {
      const db = getDb();
      const orderRef = db.collection(COLLECTIONS.orders).doc(orderId);
      const cleanReason = reason.trim();
      if (cleanReason.length < 5) {
        throw new HttpAppError(400, "Berikan alasan pembatalan minimal 5 karakter.", "INVALID_REASON");
      }

      return db.runTransaction(async (tx) => {
        const snap = await tx.get(orderRef);
        if (!snap.exists) {
          throw new HttpAppError(404, "Pesanan tidak ditemukan.", "ORDER_NOT_FOUND");
        }
        const order = { ...snap.data(), id: snap.id } as Order;

        if (actor.role === "umkm" && order.umkmId !== actor.uid) {
          throw new HttpAppError(403, "Anda tidak berhak membatalkan pesanan ini.", "FORBIDDEN");
        }
        if (actor.role !== "umkm" && actor.role !== "admin") {
          throw new HttpAppError(403, "Anda tidak memiliki izin membatalkan pesanan.", "FORBIDDEN");
        }

        assertTransition(order.status, "cancelled", actor.role);

        const patch: Partial<Order> = {
          status: "cancelled",
          cancelledAt: now,
          commissionStatus: "cancelled",
          lastStatusNote: cleanReason,
          updatedAt: now,
        };

        const history = makeHistoryDoc(newId, now, {
          orderId,
          umkmId: order.umkmId,
          studentId: order.studentId,
          fromStatus: order.status,
          toStatus: "cancelled",
          changedBy: actor.uid,
          changedByRole: actor.role,
          changedByName: actor.displayName,
          note: cleanReason,
        });

        tx.update(orderRef, stripUndefined(patch));
        tx.set(db.collection(COLLECTIONS.orderStatusHistory).doc(history.id), stripUndefined(history));

        if (actor.role === "admin") {
          const log = makeAdminLogDoc(newId, now, actor, {
            action: "cancel_order",
            targetType: "orders",
            targetId: orderId,
            details: `Membatalkan pesanan ${order.code}: ${cleanReason} (komisi batal = Rp0).`,
          });
          tx.set(db.collection(COLLECTIONS.adminLogs).doc(log.id), stripUndefined(log));
          for (const uid of [order.umkmId, order.studentId]) {
            const notif = makeNotifDoc(newId, now, {
              userId: uid,
              title: "Pesanan Dibatalkan oleh Admin",
              message: `Pesanan ${order.code} dibatalkan. Catatan: ${cleanReason}`,
              link: uid === order.umkmId ? `/dashboard/umkm/pesanan/${orderId}` : `/dashboard/mahasiswa/pesanan/${orderId}`,
              createdBy: actor.uid,
            });
            tx.set(db.collection(COLLECTIONS.notifications).doc(notif.id), stripUndefined(notif));
          }
        } else {
          const notif = makeNotifDoc(newId, now, {
            userId: order.studentId,
            title: "Pesanan Dibatalkan UMKM",
            message: `${order.umkmName} membatalkan pesanan ${order.code}. Alasan: ${cleanReason}`,
            link: `/dashboard/mahasiswa/pesanan/${orderId}`,
            createdBy: actor.uid,
          });
          tx.set(db.collection(COLLECTIONS.notifications).doc(notif.id), stripUndefined(notif));
        }

        return { ...order, ...patch };
      });
    },
    async rejectOrderAtomic({ orderId, actor, reason, now, newId }) {
      const db = getDb();
      const orderRef = db.collection(COLLECTIONS.orders).doc(orderId);
      const cleanReason = reason.trim();
      if (cleanReason.length < 5) {
        throw new HttpAppError(400, "Berikan alasan penolakan minimal 5 karakter.", "INVALID_REASON");
      }

      return db.runTransaction(async (tx) => {
        const snap = await tx.get(orderRef);
        if (!snap.exists) {
          throw new HttpAppError(404, "Pesanan tidak ditemukan.", "ORDER_NOT_FOUND");
        }
        const order = { ...snap.data(), id: snap.id } as Order;

        if (actor.role !== "student" || order.studentId !== actor.uid) {
          throw new HttpAppError(403, "Pesanan ini bukan milik Anda.", "FORBIDDEN");
        }

        assertTransition(order.status, "rejected", "student");

        const patch: Partial<Order> = {
          status: "rejected",
          commissionStatus: "cancelled",
          lastStatusNote: cleanReason,
          updatedAt: now,
        };

        const history = makeHistoryDoc(newId, now, {
          orderId,
          umkmId: order.umkmId,
          studentId: order.studentId,
          fromStatus: order.status,
          toStatus: "rejected",
          changedBy: actor.uid,
          changedByRole: "student",
          changedByName: actor.displayName,
          note: cleanReason,
        });

        const notif = makeNotifDoc(newId, now, {
          userId: order.umkmId,
          title: "Pesanan Ditolak",
          message: `${actor.displayName} menolak pesanan ${order.code}. Alasan: ${cleanReason}`,
          link: `/dashboard/umkm/pesanan/${orderId}`,
          createdBy: actor.uid,
        });

        tx.update(orderRef, stripUndefined(patch));
        tx.set(db.collection(COLLECTIONS.orderStatusHistory).doc(history.id), stripUndefined(history));
        tx.set(db.collection(COLLECTIONS.notifications).doc(notif.id), stripUndefined(notif));

        return { ...order, ...patch };
      });
    },
    async recordRefundCorrectionAtomic({ orderId, actor, reason, now, newId }) {
      const db = getDb();
      const orderRef = db.collection(COLLECTIONS.orders).doc(orderId);
      const entryRef = db.collection(COLLECTIONS.commissionEntries).doc(orderId);

      return db.runTransaction(async (tx) => {
        const [orderSnap, entrySnap] = await Promise.all([tx.get(orderRef), tx.get(entryRef)]);
        if (!orderSnap.exists) {
          throw new HttpAppError(404, "Pesanan tidak ditemukan.", "ORDER_NOT_FOUND");
        }
        const order = { ...orderSnap.data(), id: orderSnap.id } as Order;

        if (order.status !== "completed") {
          throw new HttpAppError(
            409,
            "Koreksi refund hanya dapat dicatat untuk pesanan yang sudah berstatus Selesai.",
            "ORDER_NOT_COMPLETED",
          );
        }
        if (order.commissionRefunded) {
          throw new HttpAppError(
            409,
            "Koreksi refund untuk pesanan ini sudah tercatat sebelumnya.",
            "ALREADY_REFUNDED",
          );
        }

        const entry = entrySnap.exists ? ({ ...entrySnap.data(), id: entrySnap.id } as CommissionEntry) : null;
        const resolved = resolveOrderCommission(order);
        const commissionDelta = entry ? -Math.round(entry.commissionAmount) : -resolved.baseCommissionAmount;
        const studentNetDelta = entry ? -Math.round(entry.studentNetAmount) : -resolved.studentNetAmount;

        const adjustment: CommissionAdjustment = {
          id: newId(),
          orderId,
          orderCode: order.code,
          entryId: entry?.id ?? `legacy_${orderId}`,
          studentId: order.studentId,
          studentName: order.studentName,
          categoryId: order.categoryId,
          serviceId: order.serviceId,
          serviceTitle: order.serviceTitle,
          type: "refund_correction",
          commissionDelta,
          studentNetDelta,
          reason: reason.trim(),
          createdBy: actor.uid,
          createdByName: actor.displayName,
          createdAt: now,
          updatedAt: now,
        };

        const patch: Partial<Order> = {
          commissionRefunded: true,
          commissionAdjustmentTotal: Math.round((order.commissionAdjustmentTotal ?? 0) + commissionDelta),
          updatedAt: now,
        };

        const log = makeAdminLogDoc(newId, now, actor, {
          action: "commission_refund_correction",
          targetType: "commission_adjustments",
          targetId: adjustment.id,
          details: `Mencatat koreksi refund pesanan ${order.code} (koreksi komisi: Rp${commissionDelta.toLocaleString("id-ID")}). Alasan: ${adjustment.reason}`,
        });

        const notifStudent = makeNotifDoc(newId, now, {
          userId: order.studentId,
          title: "Catatan Koreksi Refund Pesanan",
          message: `Admin mencatat koreksi refund untuk pesanan ${order.code}. Alasan: ${adjustment.reason}`,
          link: `/dashboard/mahasiswa/pesanan/${orderId}`,
          createdBy: actor.uid,
        });

        // PENTING: Riwayat `commission_entries` TIDAK dihapus; koreksi hanya ditambahkan sebagai catatan baru.
        tx.set(db.collection(COLLECTIONS.commissionAdjustments).doc(adjustment.id), stripUndefined(adjustment));
        tx.update(orderRef, stripUndefined(patch));
        tx.set(db.collection(COLLECTIONS.adminLogs).doc(log.id), stripUndefined(log));
        tx.set(db.collection(COLLECTIONS.notifications).doc(notifStudent.id), stripUndefined(notifStudent));

        return { order: { ...order, ...patch }, adjustment };
      });
    },
  };
}

const defaultDeps: CommissionHandlerDeps = {
  authenticate: authenticateRequest,
  getStore: () => createFirestoreCommissionStore(getAdminDb),
  rateLimiter: createMemoryRateLimiter(),
  now: nowISO,
  newId: () => randomUUID(),
};

function handleError(err: unknown): NextResponse {
  if (err instanceof HttpAuthError) {
    return NextResponse.json({ error: err.message, code: "AUTH_ERROR" }, { status: err.status });
  }
  if (err instanceof HttpAppError) {
    return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
  }
  if (err instanceof CommissionValidationError) {
    return NextResponse.json({ error: err.message, code: err.code }, { status: 400 });
  }
  if (err instanceof TransitionError) {
    return NextResponse.json({ error: err.message, code: "INVALID_TRANSITION" }, { status: 409 });
  }
  if (err instanceof ServerConfigError) {
    return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
  }
  console.error("[commission-api]", err);
  return NextResponse.json({ error: "Terjadi kesalahan internal server." }, { status: 500 });
}

function checkRateLimit(request: Request, limiter: RateLimiter, bucket: string): NextResponse | null {
  const ip = getClientIp(request);
  const res = limiter.check(`${bucket}:${ip}`, 60, 60_000);
  if (!res.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi dalam beberapa saat.", code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(res.retryAfterSeconds) } },
    );
  }
  return null;
}

function assertAdminActor(actor: AuthenticatedActor): void {
  if (actor.role !== "admin") {
    throw new HttpAuthError(403, "Akses ditolak. Hanya Admin yang dapat mengelola komisi transaksi.");
  }
}

/* ==================== HANDLER 1: GET /api/commission/rules ==================== */

export async function handleGetCommissionRules(
  request: Request,
  deps: CommissionHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "commission-rules-get");
    if (limited) return limited;

    const actor = await deps.authenticate(request);
    const store = deps.getStore();
    const rules = await store.listRules();
    const globalRule = rules.find((r) => r.scope === "global") ?? {
      ...DEFAULT_GLOBAL_COMMISSION_RULE,
      updatedBy: "system",
      updatedByName: "Default Sistem",
      createdAt: deps.now(),
      updatedAt: deps.now(),
    };

    const includeHistory = new URL(request.url).searchParams.get("includeHistory") === "1";
    const histories = includeHistory && actor.role === "admin" ? await store.listRuleHistories() : [];

    return NextResponse.json(
      {
        globalRule,
        rules,
        histories,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== HANDLER 2: PUT /api/commission/rules ==================== */

export async function handleSaveCommissionRule(
  request: Request,
  deps: CommissionHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "commission-rules-put");
    if (limited) return limited;

    const actor = await deps.authenticate(request);
    assertAdminActor(actor);

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = validate(commissionRuleInputSchema, body);
    if (!parsed.ok) {
      throw new HttpAppError(400, parsed.message, "VALIDATION_ERROR");
    }

    const store = deps.getStore();
    const data = parsed.data;
    if (data.scope !== "global" && !isValidEntityId(data.targetId)) {
      throw new HttpAppError(400, "ID target kategori atau layanan tidak valid.", "INVALID_ID");
    }
    const ruleId = makeCommissionRuleId(data.scope, data.targetId);

    let targetName = "Global (Semua Layanan)";
    if (data.scope === "category") {
      const cat = await store.getCategory(data.targetId!);
      if (!cat) throw new HttpAppError(404, "Kategori tujuan tidak ditemukan.", "CATEGORY_NOT_FOUND");
      targetName = cat.name;
    } else if (data.scope === "service") {
      const svc = await store.getService(data.targetId!);
      if (!svc) throw new HttpAppError(404, "Layanan tujuan tidak ditemukan.", "SERVICE_NOT_FOUND");
      targetName = svc.title;
      // Validasi: jika aturan layanan aktif, komisi tidak boleh melebihi harga paket layanan tersebut
      if (data.enabled) {
        const candidateSpec: CommissionRuleSpec = {
          id: ruleId,
          scope: "service",
          targetId: svc.id,
          targetName,
          enabled: data.enabled,
          type: data.type,
          value: data.value,
          minAmount: data.minAmount,
          maxAmount: data.maxAmount,
        };
        for (const pkg of svc.packages) {
          calculateCommission(pkg.price, candidateSpec);
        }
      }
    }

    const existing = await store.getRule(ruleId);
    const now = deps.now();
    const savedRule: CommissionRule = {
      id: ruleId,
      scope: data.scope,
      targetId: data.scope === "global" ? null : data.targetId,
      targetName,
      enabled: data.enabled,
      type: data.type,
      value: data.value,
      minAmount: data.minAmount,
      maxAmount: data.maxAmount,
      updatedBy: actor.uid,
      updatedByName: actor.displayName,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    // Validasi akhir via engine tunggal
    calculateCommission(100_000_000, savedRule);

    const history: CommissionRuleHistory = {
      id: deps.newId(),
      ruleId,
      scope: savedRule.scope,
      targetId: savedRule.targetId,
      targetName: savedRule.targetName,
      action: existing ? "update" : "create",
      before: existing ? pickRuleSnapshot(existing) : null,
      after: pickRuleSnapshot(savedRule),
      note: data.note || (existing ? "Memperbarui pengaturan komisi transaksi." : "Membuat aturan komisi transaksi."),
      changedBy: actor.uid,
      changedByName: actor.displayName,
      createdAt: now,
      updatedAt: now,
    };

    const log = makeAdminLogDoc(deps.newId, now, actor, {
      action: existing ? "update_commission_rule" : "create_commission_rule",
      targetType: "commission_rules",
      targetId: ruleId,
      details: `${existing ? "Memperbarui" : "Membuat"} aturan komisi [${savedRule.scope}] ${savedRule.targetName}: ${
        savedRule.enabled
          ? `${savedRule.type === "percentage" ? `${savedRule.value}%` : `Rp${savedRule.value.toLocaleString("id-ID")}`}`
          : "Nonaktif"
      }${data.note ? ` (${data.note})` : ""}.`,
    });

    await store.saveRuleWithAudit(savedRule, history, log);
    return NextResponse.json({ rule: savedRule, history }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== HANDLER 3: DELETE /api/commission/rules ==================== */

export async function handleDeleteCommissionRule(
  request: Request,
  deps: CommissionHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "commission-rules-delete");
    if (limited) return limited;

    const actor = await deps.authenticate(request);
    assertAdminActor(actor);

    const url = new URL(request.url);
    const ruleId = url.searchParams.get("id")?.trim() ?? "";
    const note = url.searchParams.get("note")?.trim() ?? "";
    if (!ruleId || !isValidEntityId(ruleId)) {
      throw new HttpAppError(400, "Parameter id aturan tidak valid atau wajib diisi.", "MISSING_RULE_ID");
    }
    if (ruleId === "global") {
      throw new HttpAppError(
        400,
        "Aturan global tidak dapat dihapus. Nonaktifkan atau atur nilainya ke 0.",
        "CANNOT_DELETE_GLOBAL",
      );
    }

    const store = deps.getStore();
    const existing = await store.getRule(ruleId);
    if (!existing) {
      throw new HttpAppError(404, "Aturan khusus komisi tidak ditemukan.", "RULE_NOT_FOUND");
    }

    const now = deps.now();
    const history: CommissionRuleHistory = {
      id: deps.newId(),
      ruleId: existing.id,
      scope: existing.scope,
      targetId: existing.targetId,
      targetName: existing.targetName,
      action: "delete",
      before: pickRuleSnapshot(existing),
      after: null,
      note: note || `Menghapus aturan khusus komisi (${existing.targetName}).`,
      changedBy: actor.uid,
      changedByName: actor.displayName,
      createdAt: now,
      updatedAt: now,
    };

    const log = makeAdminLogDoc(deps.newId, now, actor, {
      action: "delete_commission_rule",
      targetType: "commission_rules",
      targetId: existing.id,
      details: `Menghapus aturan khusus komisi [${existing.scope}] ${existing.targetName}.`,
    });

    await store.deleteRuleWithAudit(existing.id, history, log);
    return NextResponse.json({ deletedId: existing.id, history }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== HANDLER 4: POST /api/commission/simulate ==================== */

export async function handleSimulateCommission(
  request: Request,
  deps: CommissionHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "commission-simulate");
    if (limited) return limited;

    const actor = await deps.authenticate(request);
    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = validate(commissionSimulateSchema, body);
    if (!parsed.ok) {
      throw new HttpAppError(400, parsed.message, "VALIDATION_ERROR");
    }

    const store = deps.getStore();
    const rules = await store.listRules();
    const { grossAmount, categoryId, serviceId, draftRule } = parsed.data;

    let effectiveRule: CommissionRuleSpec;
    if (draftRule) {
      assertAdminActor(actor);
      effectiveRule = {
        id: "draft",
        scope: draftRule.scope,
        targetId: draftRule.targetId,
        targetName: draftRule.targetName ?? "Draft Simulasi",
        enabled: draftRule.enabled,
        type: draftRule.type,
        value: draftRule.value,
        minAmount: draftRule.minAmount ?? null,
        maxAmount: draftRule.maxAmount ?? null,
      };
    } else {
      effectiveRule = resolveApplicableRule(rules, { serviceId, categoryId });
    }

    const result = calculateCommission(grossAmount, effectiveRule);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== HANDLER 5: POST /api/orders ==================== */

export async function handleCreateOrder(
  request: Request,
  deps: CommissionHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "orders-create");
    if (limited) return limited;

    const actor = await deps.authenticate(request);
    if (actor.role !== "umkm") {
      throw new HttpAuthError(403, "Hanya akun UMKM yang dapat membuat pesanan layanan.");
    }

    const body = (await request.json().catch(() => null)) as {
      serviceId?: string;
      packageId?: string;
      brief?: Record<string, unknown>;
    } | null;

    const serviceId = typeof body?.serviceId === "string" ? body.serviceId.trim() : "";
    const packageId = typeof body?.packageId === "string" ? body.packageId.trim() : "";
    if (!serviceId || !packageId || !body?.brief) {
      throw new HttpAppError(400, "Data layanan, paket, dan formulir brief wajib dilengkapi.", "INVALID_PAYLOAD");
    }
    if (!isValidEntityId(serviceId)) {
      throw new HttpAppError(400, "ID layanan tidak valid.", "INVALID_ID");
    }

    const store = deps.getStore();
    const service = await store.getService(serviceId);
    if (!service || service.status !== "active") {
      throw new HttpAppError(404, "Layanan tidak ditemukan atau sedang tidak aktif.", "SERVICE_UNAVAILABLE");
    }

    const pkg = service.packages.find((p) => p.id === packageId);
    if (!pkg) {
      throw new HttpAppError(404, "Paket layanan tidak ditemukan.", "PACKAGE_NOT_FOUND");
    }

    const v = validate(orderBriefSchema, {
      ...body.brief,
      packageName: pkg.name,
      revisionLimit: pkg.revisions,
      notes: typeof body.brief.notes === "string" ? body.brief.notes : "",
    });
    if (!v.ok) {
      throw new HttpAppError(400, v.message, "BRIEF_VALIDATION_ERROR");
    }
    if (v.data.references.some((ref) => !isSafeAttachmentUrl(ref.url))) {
      throw new HttpAppError(
        400,
        "URL lampiran brief tidak diizinkan. Hanya https:// atau path internal aman yang diperbolehkan.",
        "INVALID_FILE_URL",
      );
    }

    const [studentProfile, umkmProfile, rules] = await Promise.all([
      store.getStudentProfile(service.studentId),
      store.getUmkmProfile(actor.uid),
      store.listRules(),
    ]);

    const now = deps.now();
    const orderId = deps.newId();
    const code = generateOrderCode();
    const dpAmount = Math.round((pkg.price * pkg.dpPercent) / 100);
    const deadlineISO = v.data.deadline.includes("T")
      ? v.data.deadline
      : new Date(v.data.deadline + "T23:59:59").toISOString();

    // Perhitungan komisi dilakukan 100% di server menggunakan SATU fungsi tunggal
    const commissionSnapshot = buildOrderCommissionSnapshot(
      pkg.price,
      rules,
      { serviceId: service.id, categoryId: service.categoryId },
      now,
    );

    const order: Order = {
      id: orderId,
      code,
      umkmId: actor.uid,
      studentId: service.studentId,
      serviceId: service.id,
      categoryId: service.categoryId,
      serviceTitle: service.title,
      studentName: studentProfile?.fullName ?? "Mahasiswa",
      umkmName: umkmProfile?.businessName ?? actor.displayName,
      packageSnapshot: pkg,
      totalPrice: pkg.price,
      dpPercent: pkg.dpPercent,
      dpAmount,
      revisionLimit: pkg.revisions,
      revisionsUsed: 0,
      deadline: deadlineISO,
      status: "pending_acceptance",
      paymentStatus: "none",
      deliverableCount: 0,
      reviewed: false,
      lastStatusNote: "Pesanan dibuat bersama formulir brief standar.",
      commissionSnapshot,
      commissionStatus: "estimated",
      commissionEarnedAt: null,
      commissionRefunded: false,
      commissionAdjustmentTotal: 0,
      createdAt: now,
      updatedAt: now,
    };

    const brief: OrderBrief = {
      id: orderId,
      orderId,
      umkmId: actor.uid,
      studentId: service.studentId,
      title: v.data.title,
      serviceType: v.data.serviceType,
      description: v.data.description,
      goal: v.data.goal,
      references: v.data.references,
      referenceLinks: v.data.referenceLinks,
      outputFormat: v.data.outputFormat,
      requiredText: v.data.requiredText,
      colorConcept: v.data.colorConcept,
      deadline: deadlineISO,
      packageName: pkg.name,
      revisionLimit: pkg.revisions,
      notes: v.data.notes,
      createdAt: now,
      updatedAt: now,
    };

    const history = makeHistoryDoc(deps.newId, now, {
      orderId,
      umkmId: actor.uid,
      studentId: service.studentId,
      fromStatus: null,
      toStatus: "pending_acceptance",
      changedBy: actor.uid,
      changedByRole: "umkm",
      changedByName: order.umkmName,
      note: "Pesanan dibuat dan brief pekerjaan dikirim.",
    });

    const notification = makeNotifDoc(deps.newId, now, {
      userId: service.studentId,
      title: "Pesanan Baru Masuk",
      message: `${order.umkmName} memesan "${service.title}" (${code}).`,
      link: `/dashboard/mahasiswa/pesanan/${orderId}`,
      createdBy: actor.uid,
    });

    await store.createOrderAtomic({ order, brief, history, notification });
    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== HANDLER 6: POST /api/orders/[id]/complete ==================== */

export async function handleCompleteOrder(
  request: Request,
  orderId: string,
  deps: CommissionHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "orders-complete");
    if (limited) return limited;

    if (!isValidEntityId(orderId)) {
      throw new HttpAppError(400, "ID pesanan tidak valid.", "INVALID_ID");
    }

    const actor = await deps.authenticate(request);
    if (actor.role !== "umkm" && actor.role !== "admin") {
      throw new HttpAuthError(403, "Hanya UMKM pemesan atau Admin yang dapat mengonfirmasi pesanan selesai.");
    }

    const body = (await request.json().catch(() => ({}))) as { note?: string } | null;
    const note = typeof body?.note === "string" ? body.note.slice(0, 1000) : "";

    const result = await deps.getStore().completeOrderAtomic({
      orderId,
      actor,
      note,
      now: deps.now(),
      newId: deps.newId,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== HANDLER 7: POST /api/orders/[id]/cancel ==================== */

export async function handleCancelOrder(
  request: Request,
  orderId: string,
  deps: CommissionHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "orders-cancel");
    if (limited) return limited;

    if (!isValidEntityId(orderId)) {
      throw new HttpAppError(400, "ID pesanan tidak valid.", "INVALID_ID");
    }

    const actor = await deps.authenticate(request);
    if (actor.role !== "umkm" && actor.role !== "admin") {
      throw new HttpAuthError(403, "Anda tidak memiliki hak membatalkan pesanan.");
    }

    const body = (await request.json().catch(() => ({}))) as { reason?: string } | null;
    const reason = typeof body?.reason === "string" ? body.reason : "";

    const order = await deps.getStore().cancelOrderAtomic({
      orderId,
      actor,
      reason,
      now: deps.now(),
      newId: deps.newId,
    });

    return NextResponse.json({ order }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== HANDLER 8: POST /api/orders/[id]/reject ==================== */

export async function handleRejectOrder(
  request: Request,
  orderId: string,
  deps: CommissionHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "orders-reject");
    if (limited) return limited;

    if (!isValidEntityId(orderId)) {
      throw new HttpAppError(400, "ID pesanan tidak valid.", "INVALID_ID");
    }

    const actor = await deps.authenticate(request);
    if (actor.role !== "student") {
      throw new HttpAuthError(403, "Hanya mahasiswa penyedia layanan yang dapat menolak pesanan masuk.");
    }

    const body = (await request.json().catch(() => ({}))) as { reason?: string } | null;
    const reason = typeof body?.reason === "string" ? body.reason : "";

    const order = await deps.getStore().rejectOrderAtomic({
      orderId,
      actor,
      reason,
      now: deps.now(),
      newId: deps.newId,
    });

    return NextResponse.json({ order }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== HANDLER 9: POST /api/admin/commission/refund ==================== */

export async function handleRecordCommissionRefund(
  request: Request,
  deps: CommissionHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "commission-refund");
    if (limited) return limited;

    const actor = await deps.authenticate(request);
    assertAdminActor(actor);

    const body = (await request.json().catch(() => null)) as unknown;
    const parsed = validate(commissionRefundSchema, body);
    if (!parsed.ok) {
      throw new HttpAppError(400, parsed.message, "VALIDATION_ERROR");
    }
    if (!isValidEntityId(parsed.data.orderId)) {
      throw new HttpAppError(400, "ID pesanan tidak valid.", "INVALID_ID");
    }

    const result = await deps.getStore().recordRefundCorrectionAtomic({
      orderId: parsed.data.orderId,
      actor,
      reason: parsed.data.reason,
      now: deps.now(),
      newId: deps.newId,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== HANDLER 10: GET /api/admin/commission/report ==================== */

export type { CommissionReportResponse, CommissionReportRow };
export { buildCommissionReport };

export async function handleGetCommissionReport(
  request: Request,
  deps: CommissionHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "commission-report");
    if (limited) return limited;

    const actor = await deps.authenticate(request);
    assertAdminActor(actor);

    const url = new URL(request.url);
    const store = deps.getStore();
    const [orders, categories, adjustments] = await Promise.all([
      store.listOrders(),
      store.listCategories(),
      store.listAdjustments(),
    ]);

    const report = buildCommissionReport({
      orders,
      categories,
      adjustments,
      filters: {
        from: url.searchParams.get("from"),
        to: url.searchParams.get("to"),
        categoryId: url.searchParams.get("categoryId"),
        studentId: url.searchParams.get("studentId"),
        status: url.searchParams.get("status"),
      },
    });

    return NextResponse.json(report, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return handleError(err);
  }
}
