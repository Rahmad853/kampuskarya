import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import type { Firestore } from "firebase-admin/firestore";
import { COLLECTIONS } from "@/lib/collections";
import { assertTransition, TransitionError } from "@/lib/order-status";
import { isSafeHttpUrl, isSafeInternalPath, nowISO } from "@/lib/utils";
import {
  deliverableSchema,
  paymentProofSchema,
  reviewSchema,
  revisionRequestSchema,
  validate,
} from "@/lib/validators";
import type {
  AdminLog,
  AppNotification,
  Deliverable,
  Order,
  OrderStatusHistory,
  PaymentSimulation,
  Review,
  Revision,
  Service,
  ServiceStatus,
  StudentProfile,
} from "@/types";
import { authenticateRequest, HttpAuthError, type AuthenticatedActor } from "./auth";
import { HttpAppError } from "./commission-handlers";
import { getAdminDb, ServerConfigError } from "./firebase-admin";
import { createMemoryRateLimiter, getClientIp, type RateLimiter } from "./rate-limit";
import { isValidEntityId } from "./storage-authz";

export interface WorkflowHandlerDeps {
  authenticate: (request: Request) => Promise<AuthenticatedActor>;
  getDb: () => Firestore;
  rateLimiter: RateLimiter;
  now: () => string;
  newId: () => string;
}

const defaultDeps: WorkflowHandlerDeps = {
  authenticate: authenticateRequest,
  getDb: getAdminDb,
  rateLimiter: createMemoryRateLimiter(),
  now: nowISO,
  newId: () => randomUUID(),
};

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

function isSafeFileUrl(url: string): boolean {
  return isSafeInternalPath(url) || isSafeHttpUrl(url);
}

async function listActiveAdminUids(db: Firestore): Promise<string[]> {
  const snap = await db.collection(COLLECTIONS.users).where("role", "==", "admin").get();
  return snap.docs
    .filter((d) => d.data()?.status === "active")
    .map((d) => d.id);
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

function handleError(err: unknown): NextResponse {
  if (err instanceof HttpAuthError) {
    return NextResponse.json({ error: err.message, code: "AUTH_ERROR" }, { status: err.status });
  }
  if (err instanceof HttpAppError) {
    return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
  }
  if (err instanceof TransitionError) {
    return NextResponse.json({ error: err.message, code: "INVALID_TRANSITION" }, { status: 409 });
  }
  if (err instanceof ServerConfigError) {
    return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
  }
  console.error("[workflow-api]", err);
  return NextResponse.json({ error: "Terjadi kesalahan internal server." }, { status: 500 });
}

/* ==================== 1. POST /api/orders/[id]/accept ==================== */

export async function handleAcceptOrder(
  request: Request,
  orderId: string,
  deps: WorkflowHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "orders-accept");
    if (limited) return limited;

    if (!isValidEntityId(orderId)) {
      throw new HttpAppError(400, "ID pesanan tidak valid.", "INVALID_ID");
    }

    const actor = await deps.authenticate(request);
    if (actor.role !== "student") {
      throw new HttpAuthError(403, "Hanya mahasiswa penyedia jasa yang dapat menerima pesanan.");
    }

    const body = (await request.json().catch(() => ({}))) as { note?: unknown } | null;
    const rawNote = typeof body?.note === "string" ? body.note.trim().slice(0, 500) : "";

    const db = deps.getDb();
    const orderRef = db.collection(COLLECTIONS.orders).doc(orderId);
    const now = deps.now();

    const updatedOrder = await db.runTransaction(async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists) {
        throw new HttpAppError(404, "Pesanan tidak ditemukan.", "ORDER_NOT_FOUND");
      }
      const order = { ...snap.data(), id: snap.id } as Order;
      if (order.studentId !== actor.uid) {
        throw new HttpAuthError(403, "Pesanan ini bukan milik Anda.");
      }

      assertTransition(order.status, "accepted", "student");
      assertTransition("accepted", "waiting_dp_proof", "system");

      const h1 = makeHistoryDoc(deps.newId, now, {
        orderId,
        umkmId: order.umkmId,
        studentId: order.studentId,
        fromStatus: order.status,
        toStatus: "accepted",
        changedBy: actor.uid,
        changedByRole: "student",
        changedByName: actor.displayName,
        note: rawNote || "Pesanan diterima oleh mahasiswa.",
      });

      const h2 = makeHistoryDoc(deps.newId, now, {
        orderId,
        umkmId: order.umkmId,
        studentId: order.studentId,
        fromStatus: "accepted",
        toStatus: "waiting_dp_proof",
        changedBy: "system",
        changedByRole: "system",
        changedByName: "Sistem KampusKarya",
        note: `Menunggu bukti DP simulasi (${order.dpPercent}% = Rp${order.dpAmount.toLocaleString("id-ID")}).`,
      });

      const notif = makeNotifDoc(deps.newId, now, {
        userId: order.umkmId,
        title: "Pesanan Diterima — Unggah Bukti DP Simulasi",
        message: `${actor.displayName} menerima pesanan ${order.code}. Silakan unggah bukti DP simulasi.`,
        link: `/dashboard/umkm/pesanan/${orderId}`,
        createdBy: actor.uid,
      });

      const patch: Partial<Order> = {
        status: "waiting_dp_proof",
        acceptedAt: now,
        lastStatusNote: h2.note,
        updatedAt: now,
      };

      tx.update(orderRef, stripUndefined(patch));
      tx.set(db.collection(COLLECTIONS.orderStatusHistory).doc(h1.id), stripUndefined(h1));
      tx.set(db.collection(COLLECTIONS.orderStatusHistory).doc(h2.id), stripUndefined(h2));
      tx.set(db.collection(COLLECTIONS.notifications).doc(notif.id), stripUndefined(notif));

      return { ...order, ...patch };
    });

    return NextResponse.json({ order: updatedOrder }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== 2. POST /api/orders/[id]/payment-proof ==================== */

export async function handleSubmitPaymentProof(
  request: Request,
  orderId: string,
  deps: WorkflowHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "orders-payment-proof");
    if (limited) return limited;

    if (!isValidEntityId(orderId)) {
      throw new HttpAppError(400, "ID pesanan tidak valid.", "INVALID_ID");
    }

    const actor = await deps.authenticate(request);
    if (actor.role !== "umkm") {
      throw new HttpAuthError(403, "Hanya UMKM pemesan yang dapat mengunggah bukti DP simulasi.");
    }

    const body = (await request.json().catch(() => null)) as unknown;
    const v = validate(paymentProofSchema, body);
    if (!v.ok) {
      throw new HttpAppError(400, v.message, "VALIDATION_ERROR");
    }
    if (!isSafeFileUrl(v.data.proof.url)) {
      throw new HttpAppError(400, "URL bukti pembayaran tidak valid.", "INVALID_FILE_URL");
    }

    const db = deps.getDb();
    const orderRef = db.collection(COLLECTIONS.orders).doc(orderId);
    const adminUids = await listActiveAdminUids(db);
    const now = deps.now();

    const payment = await db.runTransaction(async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists) {
        throw new HttpAppError(404, "Pesanan tidak ditemukan.", "ORDER_NOT_FOUND");
      }
      const order = { ...snap.data(), id: snap.id } as Order;
      if (order.umkmId !== actor.uid) {
        throw new HttpAuthError(403, "Pesanan ini bukan milik Anda.");
      }

      assertTransition(order.status, "payment_verification", "umkm");

      const paymentId = deps.newId();
      const paymentDoc: PaymentSimulation = {
        id: paymentId,
        orderId: order.id,
        orderCode: order.code,
        umkmId: order.umkmId,
        studentId: order.studentId,
        amount: order.dpAmount,
        totalPrice: order.totalPrice,
        dpPercent: order.dpPercent,
        method: v.data.method,
        senderName: v.data.senderName,
        proof: v.data.proof,
        status: "pending",
        isSimulation: true,
        createdAt: now,
        updatedAt: now,
      };

      const h = makeHistoryDoc(deps.newId, now, {
        orderId,
        umkmId: order.umkmId,
        studentId: order.studentId,
        fromStatus: order.status,
        toStatus: "payment_verification",
        changedBy: actor.uid,
        changedByRole: "umkm",
        changedByName: actor.displayName,
        note: `Bukti pembayaran DP simulasi diunggah atas nama ${v.data.senderName}.`,
      });

      tx.set(db.collection(COLLECTIONS.paymentSimulations).doc(paymentId), stripUndefined(paymentDoc));
      tx.update(orderRef, {
        status: "payment_verification",
        paymentStatus: "pending",
        lastStatusNote: h.note,
        updatedAt: now,
      });
      tx.set(db.collection(COLLECTIONS.orderStatusHistory).doc(h.id), stripUndefined(h));

      for (const adminUid of adminUids) {
        const notif = makeNotifDoc(deps.newId, now, {
          userId: adminUid,
          title: "Verifikasi Pembayaran Simulasi",
          message: `Bukti DP simulasi pesanan ${order.code} siap diperiksa.`,
          link: "/dashboard/admin/pembayaran",
          createdBy: actor.uid,
        });
        tx.set(db.collection(COLLECTIONS.notifications).doc(notif.id), stripUndefined(notif));
      }

      return paymentDoc;
    });

    return NextResponse.json({ payment }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== 3. POST /api/admin/payments/[id]/verify ==================== */

export async function handleVerifyPayment(
  request: Request,
  paymentId: string,
  deps: WorkflowHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "admin-payments-verify");
    if (limited) return limited;

    if (!isValidEntityId(paymentId)) {
      throw new HttpAppError(400, "ID pembayaran tidak valid.", "INVALID_ID");
    }

    const actor = await deps.authenticate(request);
    if (actor.role !== "admin") {
      throw new HttpAuthError(403, "Hanya Admin yang dapat memverifikasi pembayaran simulasi.");
    }

    const body = (await request.json().catch(() => null)) as { decision?: unknown; note?: unknown } | null;
    const decision = body?.decision === "approved" || body?.decision === "rejected" ? body.decision : null;
    if (!decision) {
      throw new HttpAppError(400, "Keputusan verifikasi harus 'approved' atau 'rejected'.", "VALIDATION_ERROR");
    }
    const cleanNote = typeof body?.note === "string" ? body.note.trim().slice(0, 1000) : "";
    if (decision === "rejected" && cleanNote.length < 5) {
      throw new HttpAppError(400, "Berikan alasan penolakan bukti pembayaran minimal 5 karakter.", "VALIDATION_ERROR");
    }

    const db = deps.getDb();
    const paymentRef = db.collection(COLLECTIONS.paymentSimulations).doc(paymentId);
    const now = deps.now();

    const updatedPayment = await db.runTransaction(async (tx) => {
      const pSnap = await tx.get(paymentRef);
      if (!pSnap.exists) {
        throw new HttpAppError(404, "Data pembayaran simulasi tidak ditemukan.", "PAYMENT_NOT_FOUND");
      }
      const payment = { ...pSnap.data(), id: pSnap.id } as PaymentSimulation;
      if (payment.status !== "pending") {
        throw new HttpAppError(409, "Pembayaran ini sudah diverifikasi sebelumnya.", "ALREADY_VERIFIED");
      }

      const orderRef = db.collection(COLLECTIONS.orders).doc(payment.orderId);
      const oSnap = await tx.get(orderRef);
      if (!oSnap.exists) {
        throw new HttpAppError(404, "Pesanan terkait tidak ditemukan.", "ORDER_NOT_FOUND");
      }
      const order = { ...oSnap.data(), id: oSnap.id } as Order;

      const nextStatus = decision === "approved" ? "in_progress" : "waiting_dp_proof";
      assertTransition(order.status, nextStatus, "admin");

      const finalNote =
        cleanNote ||
        (decision === "approved" ? "Bukti pembayaran DP simulasi disetujui." : "Bukti pembayaran ditolak.");

      const h = makeHistoryDoc(deps.newId, now, {
        orderId: order.id,
        umkmId: order.umkmId,
        studentId: order.studentId,
        fromStatus: order.status,
        toStatus: nextStatus,
        changedBy: actor.uid,
        changedByRole: "admin",
        changedByName: actor.displayName,
        note: finalNote,
      });

      const log = makeAdminLogDoc(deps.newId, now, actor, {
        action: "verify_payment",
        targetType: "payment_simulations",
        targetId: paymentId,
        details: `${decision === "approved" ? "Menyetujui" : "Menolak"} DP simulasi pesanan ${order.code}: ${finalNote}`,
      });

      const notifUmkm = makeNotifDoc(deps.newId, now, {
        userId: order.umkmId,
        title: decision === "approved" ? "Pembayaran DP Simulasi Disetujui" : "Pembayaran DP Simulasi Ditolak",
        message:
          decision === "approved"
            ? `Pembayaran DP simulasi untuk ${order.code} disetujui. Pekerjaan dimulai.`
            : `Bukti DP simulasi untuk ${order.code} ditolak (${finalNote}). Silakan unggah ulang.`,
        link: `/dashboard/umkm/pesanan/${order.id}`,
        createdBy: actor.uid,
      });

      const paymentPatch: Partial<PaymentSimulation> = {
        status: decision,
        reviewedBy: actor.uid,
        reviewedByName: actor.displayName,
        reviewedAt: now,
        reviewNote: finalNote,
        updatedAt: now,
      };

      tx.update(paymentRef, stripUndefined(paymentPatch));
      tx.update(
        orderRef,
        stripUndefined({
          status: nextStatus,
          paymentStatus: decision,
          ...(decision === "approved" ? { startedAt: now } : {}),
          lastStatusNote: finalNote,
          updatedAt: now,
        }),
      );
      tx.set(db.collection(COLLECTIONS.orderStatusHistory).doc(h.id), stripUndefined(h));
      tx.set(db.collection(COLLECTIONS.adminLogs).doc(log.id), stripUndefined(log));
      tx.set(db.collection(COLLECTIONS.notifications).doc(notifUmkm.id), stripUndefined(notifUmkm));

      if (decision === "approved") {
        const notifStudent = makeNotifDoc(deps.newId, now, {
          userId: order.studentId,
          title: "DP Simulasi Disetujui — Mulai Pengerjaan",
          message: `Pembayaran DP simulasi pesanan ${order.code} disetujui Admin. Anda dapat mulai mengerjakan.`,
          link: `/dashboard/mahasiswa/pesanan/${order.id}`,
          createdBy: actor.uid,
        });
        tx.set(db.collection(COLLECTIONS.notifications).doc(notifStudent.id), stripUndefined(notifStudent));
      }

      return { ...payment, ...paymentPatch };
    });

    return NextResponse.json({ payment: updatedPayment }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== 4. POST /api/orders/[id]/deliverables ==================== */

export async function handleUploadDeliverable(
  request: Request,
  orderId: string,
  deps: WorkflowHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "orders-deliverables");
    if (limited) return limited;

    if (!isValidEntityId(orderId)) {
      throw new HttpAppError(400, "ID pesanan tidak valid.", "INVALID_ID");
    }

    const actor = await deps.authenticate(request);
    if (actor.role !== "student") {
      throw new HttpAuthError(403, "Hanya mahasiswa penyedia jasa yang dapat mengunggah hasil pekerjaan.");
    }

    const body = (await request.json().catch(() => null)) as unknown;
    const v = validate(deliverableSchema, body);
    if (!v.ok) {
      throw new HttpAppError(400, v.message, "VALIDATION_ERROR");
    }
    if (v.data.files.some((f) => !isSafeFileUrl(f.url))) {
      throw new HttpAppError(400, "URL file hasil pekerjaan tidak valid.", "INVALID_FILE_URL");
    }

    const db = deps.getDb();
    const orderRef = db.collection(COLLECTIONS.orders).doc(orderId);
    const openRevisionsQuery = db
      .collection(COLLECTIONS.revisions)
      .where("orderId", "==", orderId)
      .where("status", "==", "open");
    const now = deps.now();

    const deliverable = await db.runTransaction(async (tx) => {
      const [oSnap, openRevsSnap] = await Promise.all([tx.get(orderRef), tx.get(openRevisionsQuery)]);
      if (!oSnap.exists) {
        throw new HttpAppError(404, "Pesanan tidak ditemukan.", "ORDER_NOT_FOUND");
      }
      const order = { ...oSnap.data(), id: oSnap.id } as Order;
      if (order.studentId !== actor.uid) {
        throw new HttpAuthError(403, "Pesanan ini bukan milik Anda.");
      }

      assertTransition(order.status, "submitted_for_review", "student");

      const deliverableId = deps.newId();
      const version = (order.deliverableCount ?? 0) + 1;
      const deliverableDoc: Deliverable = {
        id: deliverableId,
        orderId,
        umkmId: order.umkmId,
        studentId: order.studentId,
        version,
        files: v.data.files,
        note: v.data.note,
        createdAt: now,
        updatedAt: now,
      };

      const h = makeHistoryDoc(deps.newId, now, {
        orderId,
        umkmId: order.umkmId,
        studentId: order.studentId,
        fromStatus: order.status,
        toStatus: "submitted_for_review",
        changedBy: actor.uid,
        changedByRole: "student",
        changedByName: actor.displayName,
        note: `Hasil pekerjaan versi ${version} dikirim untuk ditinjau.`,
      });

      const notif = makeNotifDoc(deps.newId, now, {
        userId: order.umkmId,
        title: `Hasil Pekerjaan v${version} Dikirim`,
        message: `${actor.displayName} mengunggah hasil pekerjaan untuk ${order.code}. Silakan tinjau.`,
        link: `/dashboard/umkm/pesanan/${orderId}`,
        createdBy: actor.uid,
      });

      tx.set(db.collection(COLLECTIONS.deliverables).doc(deliverableId), stripUndefined(deliverableDoc));
      tx.update(orderRef, {
        status: "submitted_for_review",
        deliverableCount: version,
        lastStatusNote: h.note,
        updatedAt: now,
      });
      for (const revDoc of openRevsSnap.docs) {
        tx.update(revDoc.ref, {
          status: "resolved",
          resolvedDeliverableId: deliverableId,
          resolvedAt: now,
          updatedAt: now,
        });
      }
      tx.set(db.collection(COLLECTIONS.orderStatusHistory).doc(h.id), stripUndefined(h));
      tx.set(db.collection(COLLECTIONS.notifications).doc(notif.id), stripUndefined(notif));

      return deliverableDoc;
    });

    return NextResponse.json({ deliverable }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== 5. POST /api/orders/[id]/revisions ==================== */

export async function handleRequestRevision(
  request: Request,
  orderId: string,
  deps: WorkflowHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "orders-revisions");
    if (limited) return limited;

    if (!isValidEntityId(orderId)) {
      throw new HttpAppError(400, "ID pesanan tidak valid.", "INVALID_ID");
    }

    const actor = await deps.authenticate(request);
    if (actor.role !== "umkm") {
      throw new HttpAuthError(403, "Hanya UMKM pemesan yang dapat mengajukan permintaan revisi.");
    }

    const rawBody = (await request.json().catch(() => null)) as { note?: unknown; attachments?: unknown } | null;
    const v = validate(revisionRequestSchema, {
      note: rawBody?.note,
      attachments: rawBody?.attachments ?? [],
    });
    if (!v.ok) {
      throw new HttpAppError(400, v.message, "VALIDATION_ERROR");
    }
    if (v.data.attachments.some((a) => !isSafeFileUrl(a.url))) {
      throw new HttpAppError(400, "URL lampiran revisi tidak valid.", "INVALID_FILE_URL");
    }

    const db = deps.getDb();
    const orderRef = db.collection(COLLECTIONS.orders).doc(orderId);
    const now = deps.now();

    const revision = await db.runTransaction(async (tx) => {
      const oSnap = await tx.get(orderRef);
      if (!oSnap.exists) {
        throw new HttpAppError(404, "Pesanan tidak ditemukan.", "ORDER_NOT_FOUND");
      }
      const order = { ...oSnap.data(), id: oSnap.id } as Order;
      if (order.umkmId !== actor.uid) {
        throw new HttpAuthError(403, "Pesanan ini bukan milik Anda.");
      }

      assertTransition(order.status, "revision_requested", "umkm");

      if (order.revisionsUsed >= order.revisionLimit) {
        throw new HttpAppError(
          409,
          `Batas revisi paket (${order.revisionLimit} kali) telah habis. Tidak dapat mengajukan revisi tambahan.`,
          "REVISION_LIMIT_REACHED",
        );
      }

      const nextCount = order.revisionsUsed + 1;
      const revId = deps.newId();
      const revisionDoc: Revision = {
        id: revId,
        orderId,
        umkmId: order.umkmId,
        studentId: order.studentId,
        revisionNumber: nextCount,
        note: v.data.note,
        attachments: v.data.attachments,
        status: "open",
        resolvedDeliverableId: null,
        resolvedAt: null,
        createdAt: now,
        updatedAt: now,
      };

      const h = makeHistoryDoc(deps.newId, now, {
        orderId,
        umkmId: order.umkmId,
        studentId: order.studentId,
        fromStatus: order.status,
        toStatus: "revision_requested",
        changedBy: actor.uid,
        changedByRole: "umkm",
        changedByName: actor.displayName,
        note: `Revisi #${nextCount}/${order.revisionLimit}: ${v.data.note}`,
      });

      const notif = makeNotifDoc(deps.newId, now, {
        userId: order.studentId,
        title: `Permintaan Revisi #${nextCount}`,
        message: `${order.umkmName} meminta revisi untuk pesanan ${order.code}.`,
        link: `/dashboard/mahasiswa/pesanan/${orderId}`,
        createdBy: actor.uid,
      });

      tx.set(db.collection(COLLECTIONS.revisions).doc(revId), stripUndefined(revisionDoc));
      tx.update(orderRef, {
        status: "revision_requested",
        revisionsUsed: nextCount,
        lastStatusNote: h.note,
        updatedAt: now,
      });
      tx.set(db.collection(COLLECTIONS.orderStatusHistory).doc(h.id), stripUndefined(h));
      tx.set(db.collection(COLLECTIONS.notifications).doc(notif.id), stripUndefined(notif));

      return revisionDoc;
    });

    return NextResponse.json({ revision }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== 6. POST /api/orders/[id]/review ==================== */

export async function handleSubmitReview(
  request: Request,
  orderId: string,
  deps: WorkflowHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "orders-review");
    if (limited) return limited;

    if (!isValidEntityId(orderId)) {
      throw new HttpAppError(400, "ID pesanan tidak valid.", "INVALID_ID");
    }

    const actor = await deps.authenticate(request);
    if (actor.role !== "umkm") {
      throw new HttpAuthError(403, "Hanya UMKM pemesan yang dapat memberikan ulasan.");
    }

    const body = (await request.json().catch(() => null)) as unknown;
    const v = validate(reviewSchema, body);
    if (!v.ok) {
      throw new HttpAppError(400, v.message, "VALIDATION_ERROR");
    }

    const db = deps.getDb();
    const orderRef = db.collection(COLLECTIONS.orders).doc(orderId);
    const reviewRef = db.collection(COLLECTIONS.reviews).doc(orderId);
    const now = deps.now();

    const review = await db.runTransaction(async (tx) => {
      const [oSnap, rSnap] = await Promise.all([tx.get(orderRef), tx.get(reviewRef)]);
      if (!oSnap.exists) {
        throw new HttpAppError(404, "Pesanan tidak ditemukan.", "ORDER_NOT_FOUND");
      }
      const order = { ...oSnap.data(), id: oSnap.id } as Order;
      if (order.umkmId !== actor.uid) {
        throw new HttpAuthError(403, "Pesanan ini bukan milik Anda.");
      }
      if (order.status !== "completed") {
        throw new HttpAppError(
          409,
          "Ulasan hanya dapat diberikan setelah pesanan dikonfirmasi selesai.",
          "ORDER_NOT_COMPLETED",
        );
      }
      if (rSnap.exists || order.reviewed) {
        throw new HttpAppError(409, "Pesanan ini sudah memiliki ulasan.", "ALREADY_REVIEWED");
      }

      const reviewDoc: Review = {
        id: orderId,
        orderId,
        serviceId: order.serviceId,
        studentId: order.studentId,
        umkmId: order.umkmId,
        reviewerName: order.umkmName,
        serviceTitle: order.serviceTitle,
        rating: v.data.rating,
        comment: v.data.comment,
        status: "published",
        createdAt: now,
        updatedAt: now,
      };

      const notif = makeNotifDoc(deps.newId, now, {
        userId: order.studentId,
        title: "Ulasan Baru Diterima",
        message: `${order.umkmName} memberi rating ${v.data.rating}/5 untuk pesanan ${order.code}.`,
        link: "/dashboard/mahasiswa/ulasan",
        createdBy: actor.uid,
      });

      tx.set(reviewRef, stripUndefined(reviewDoc));
      tx.update(orderRef, { reviewed: true, updatedAt: now });
      tx.set(db.collection(COLLECTIONS.notifications).doc(notif.id), stripUndefined(notif));

      return reviewDoc;
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== 7. POST /api/student/verification ==================== */

export async function handleSubmitStudentVerification(
  request: Request,
  deps: WorkflowHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "student-verification");
    if (limited) return limited;

    const actor = await deps.authenticate(request);
    if (actor.role !== "student") {
      throw new HttpAuthError(403, "Hanya mahasiswa yang dapat mengajukan verifikasi identitas.");
    }

    const body = (await request.json().catch(() => null)) as { studentCardUrl?: unknown } | null;
    const studentCardUrl = typeof body?.studentCardUrl === "string" ? body.studentCardUrl.trim() : "";
    if (!studentCardUrl || studentCardUrl.length > 2048 || !isSafeFileUrl(studentCardUrl)) {
      throw new HttpAppError(400, "Unggah foto KTM atau bukti mahasiswa terlebih dahulu.", "VALIDATION_ERROR");
    }

    const db = deps.getDb();
    const userRef = db.collection(COLLECTIONS.users).doc(actor.uid);
    const profileRef = db.collection(COLLECTIONS.studentProfiles).doc(actor.uid);
    const adminUids = await listActiveAdminUids(db);
    const now = deps.now();

    await db.runTransaction(async (tx) => {
      const pSnap = await tx.get(profileRef);
      if (!pSnap.exists) {
        throw new HttpAppError(404, "Lengkapi profil mahasiswa terlebih dahulu.", "PROFILE_NOT_FOUND");
      }
      const profile = { ...pSnap.data(), id: pSnap.id } as StudentProfile;
      if (!profile.university || !profile.major) {
        throw new HttpAppError(
          400,
          "Lengkapi perguruan tinggi dan program studi sebelum mengajukan verifikasi.",
          "PROFILE_INCOMPLETE",
        );
      }
      if (profile.verificationStatus === "verified") {
        throw new HttpAppError(409, "Profil mahasiswa Anda sudah terverifikasi.", "ALREADY_VERIFIED");
      }
      if (profile.verificationStatus === "pending") {
        throw new HttpAppError(409, "Pengajuan verifikasi Anda sedang menunggu tinjauan Admin.", "ALREADY_PENDING");
      }

      tx.update(userRef, { studentCardUrl, updatedAt: now });
      tx.update(profileRef, {
        verificationStatus: "pending",
        verificationNote: null,
        verificationRequestedAt: now,
        updatedAt: now,
      });

      for (const adminUid of adminUids) {
        const notif = makeNotifDoc(deps.newId, now, {
          userId: adminUid,
          title: "Pengajuan Verifikasi Mahasiswa",
          message: `${profile.fullName} (${profile.university}) mengajukan verifikasi profil.`,
          link: "/dashboard/admin/verifikasi",
          createdBy: actor.uid,
        });
        tx.set(db.collection(COLLECTIONS.notifications).doc(notif.id), stripUndefined(notif));
      }
    });

    return NextResponse.json({ ok: true, verificationStatus: "pending" }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== 8. POST /api/admin/students/[id]/verify ==================== */

export async function handleDecideStudentVerification(
  request: Request,
  studentId: string,
  deps: WorkflowHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "admin-students-verify");
    if (limited) return limited;

    if (!isValidEntityId(studentId)) {
      throw new HttpAppError(400, "ID mahasiswa tidak valid.", "INVALID_ID");
    }

    const actor = await deps.authenticate(request);
    if (actor.role !== "admin") {
      throw new HttpAuthError(403, "Hanya Admin yang dapat memverifikasi profil mahasiswa.");
    }

    const body = (await request.json().catch(() => null)) as { decision?: unknown; note?: unknown } | null;
    const decision = body?.decision === "verified" || body?.decision === "rejected" ? body.decision : null;
    if (!decision) {
      throw new HttpAppError(400, "Keputusan verifikasi harus 'verified' atau 'rejected'.", "VALIDATION_ERROR");
    }
    const cleanNote = typeof body?.note === "string" ? body.note.trim().slice(0, 1000) : "";
    if (decision === "rejected" && cleanNote.length < 5) {
      throw new HttpAppError(400, "Berikan alasan penolakan verifikasi minimal 5 karakter.", "VALIDATION_ERROR");
    }

    const db = deps.getDb();
    const profileRef = db.collection(COLLECTIONS.studentProfiles).doc(studentId);
    const now = deps.now();

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(profileRef);
      if (!snap.exists) {
        throw new HttpAppError(404, "Profil mahasiswa tidak ditemukan.", "PROFILE_NOT_FOUND");
      }
      const profile = { ...snap.data(), id: snap.id } as StudentProfile;
      const finalNote =
        cleanNote || (decision === "verified" ? "Profil mahasiswa terverifikasi." : "Verifikasi ditolak.");

      const log = makeAdminLogDoc(deps.newId, now, actor, {
        action: "verify_student",
        targetType: "student_profiles",
        targetId: studentId,
        details: `${decision === "verified" ? "Menyetujui" : "Menolak"} verifikasi ${profile.fullName}: ${finalNote}`,
      });

      const notif = makeNotifDoc(deps.newId, now, {
        userId: studentId,
        title: decision === "verified" ? "Profil Mahasiswa Terverifikasi" : "Pengajuan Verifikasi Ditolak",
        message:
          decision === "verified"
            ? "Selamat! Profil mahasiswa Anda telah terverifikasi dan lencana verifikasi kini tampil di katalog."
            : `Pengajuan verifikasi ditolak: ${finalNote}. Anda dapat memperbarui data lalu mengajukan kembali.`,
        link: "/dashboard/mahasiswa/profil",
        createdBy: actor.uid,
      });

      tx.update(profileRef, {
        verificationStatus: decision,
        verificationNote: finalNote,
        verifiedAt: decision === "verified" ? now : null,
        verifiedBy: decision === "verified" ? actor.uid : null,
        updatedAt: now,
      });
      tx.set(db.collection(COLLECTIONS.adminLogs).doc(log.id), stripUndefined(log));
      tx.set(db.collection(COLLECTIONS.notifications).doc(notif.id), stripUndefined(notif));
    });

    return NextResponse.json({ ok: true, verificationStatus: decision }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}

/* ==================== 9. POST /api/admin/services/[id]/moderate ==================== */

const VALID_SERVICE_STATUSES = new Set<ServiceStatus>(["active", "inactive", "suspended"]);

export async function handleModerateService(
  request: Request,
  serviceId: string,
  deps: WorkflowHandlerDeps = defaultDeps,
): Promise<NextResponse> {
  try {
    const limited = checkRateLimit(request, deps.rateLimiter, "admin-services-moderate");
    if (limited) return limited;

    if (!isValidEntityId(serviceId)) {
      throw new HttpAppError(400, "ID layanan tidak valid.", "INVALID_ID");
    }

    const actor = await deps.authenticate(request);
    if (actor.role !== "admin") {
      throw new HttpAuthError(403, "Hanya Admin yang dapat memoderasi layanan.");
    }

    const body = (await request.json().catch(() => null)) as { status?: unknown; note?: unknown } | null;
    const status = typeof body?.status === "string" && VALID_SERVICE_STATUSES.has(body.status as ServiceStatus)
      ? (body.status as ServiceStatus)
      : null;
    if (!status) {
      throw new HttpAppError(400, "Status moderasi layanan tidak valid.", "VALIDATION_ERROR");
    }
    const cleanNote = typeof body?.note === "string" ? body.note.trim().slice(0, 1000) : "";

    const db = deps.getDb();
    const svcRef = db.collection(COLLECTIONS.services).doc(serviceId);
    const now = deps.now();

    await db.runTransaction(async (tx) => {
      const snap = await tx.get(svcRef);
      if (!snap.exists) {
        throw new HttpAppError(404, "Layanan tidak ditemukan.", "SERVICE_NOT_FOUND");
      }
      const svc = { ...snap.data(), id: snap.id } as Service;

      const log = makeAdminLogDoc(deps.newId, now, actor, {
        action: "moderate_service",
        targetType: "services",
        targetId: serviceId,
        details: `Mengubah status layanan "${svc.title}" menjadi ${status}${cleanNote ? `: ${cleanNote}` : ""}.`,
      });

      const notif = makeNotifDoc(deps.newId, now, {
        userId: svc.studentId,
        title: status === "suspended" ? "Layanan Ditangguhkan Admin" : "Status Layanan Diperbarui",
        message: `Layanan "${svc.title}" diubah menjadi ${status}${cleanNote ? ` (${cleanNote})` : ""}.`,
        link: "/dashboard/mahasiswa/layanan",
        createdBy: actor.uid,
      });

      tx.update(svcRef, {
        status,
        moderationNote: cleanNote || null,
        updatedAt: now,
      });
      tx.set(db.collection(COLLECTIONS.adminLogs).doc(log.id), stripUndefined(log));
      tx.set(db.collection(COLLECTIONS.notifications).doc(notif.id), stripUndefined(notif));
    });

    return NextResponse.json({ ok: true, status }, { status: 200 });
  } catch (err) {
    return handleError(err);
  }
}
