import { getRepo } from "@/data/runtime";
import type { BatchOp } from "@/data/types";
import { apiRequest, shouldUseServerApi } from "@/lib/api-client";
import { COLLECTIONS } from "@/lib/collections";
import {
  buildOrderCommissionSnapshot,
  DEFAULT_GLOBAL_COMMISSION_RULE,
  resolveOrderCommission,
} from "@/lib/commission";
import { assertTransition } from "@/lib/order-status";
import { generateOrderCode, nowISO, sortByDateDesc } from "@/lib/utils";
import {
  deliverableSchema,
  orderBriefSchema,
  paymentProofSchema,
  reviewSchema,
  revisionRequestSchema,
  validate,
} from "@/lib/validators";
import type {
  AppUser,
  Attachment,
  CommissionAdjustment,
  CommissionEntry,
  CommissionRule,
  Deliverable,
  Order,
  OrderBrief,
  OrderStatusHistory,
  PaymentMethod,
  PaymentSimulation,
  Review,
  Revision,
  Service,
  StudentProfile,
  UmkmProfile,
} from "@/types";
import { assertActiveUser, assertRole, AuthorizationError, makeAdminLog, makeHistory, makeNotification } from "./helpers";

export interface OrderFullDetail {
  order: Order;
  brief: OrderBrief | null;
  history: OrderStatusHistory[];
  payments: PaymentSimulation[];
  deliverables: Deliverable[];
  revisions: Revision[];
  review: Review | null;
  /** Hanya terisi untuk Mahasiswa pemilik atau Admin (tidak ditampilkan ke UMKM). */
  commissionEntry: CommissionEntry | null;
  commissionAdjustments: CommissionAdjustment[];
}

/* ==================== PEMBUATAN PESANAN + BRIEF ==================== */

export async function createOrderWithBrief(
  actor: AppUser,
  input: {
    serviceId: string;
    packageId: string;
    brief: {
      title: string;
      serviceType: string;
      description: string;
      goal: string;
      references: Attachment[];
      referenceLinks: string[];
      outputFormat: string;
      requiredText: string;
      colorConcept: string;
      deadline: string;
      notes?: string;
    };
  },
): Promise<Order> {
  assertRole(actor, ["umkm"]);

  if (shouldUseServerApi()) {
    const res = await apiRequest<{ order: Order }>("/api/orders", {
      method: "POST",
      body: input,
    });
    return res.order;
  }

  const r = getRepo();

  const service = await r.get<Service>(COLLECTIONS.services, input.serviceId);
  if (!service || service.status !== "active") {
    throw new Error("Layanan tidak ditemukan atau sedang tidak aktif.");
  }

  const pkg = service.packages.find((p) => p.id === input.packageId);
  if (!pkg) throw new Error("Paket layanan tidak ditemukan.");

  const v = validate(orderBriefSchema, {
    ...input.brief,
    packageName: pkg.name,
    revisionLimit: pkg.revisions,
    notes: input.brief.notes ?? "",
  });
  if (!v.ok) throw new Error(v.message);

  const [studentProfile, umkmProfile, commissionRules] = await Promise.all([
    r.get<StudentProfile>(COLLECTIONS.studentProfiles, service.studentId),
    r.get<UmkmProfile>(COLLECTIONS.umkmProfiles, actor.id),
    r.list<CommissionRule>(COLLECTIONS.commissionRules),
  ]);

  const now = nowISO();
  const orderId = r.newId(COLLECTIONS.orders);
  const code = generateOrderCode();
  const dpAmount = Math.round((pkg.price * pkg.dpPercent) / 100);
  const deadlineISO = v.data.deadline.includes("T") ? v.data.deadline : new Date(v.data.deadline + "T23:59:59").toISOString();
  const commissionSnapshot = buildOrderCommissionSnapshot(
    pkg.price,
    commissionRules,
    { serviceId: service.id, categoryId: service.categoryId },
    now,
  );

  const order: Order = {
    id: orderId,
    code,
    umkmId: actor.id,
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
    umkmId: actor.id,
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

  const history = makeHistory(r, {
    orderId,
    umkmId: actor.id,
    studentId: service.studentId,
    fromStatus: null,
    toStatus: "pending_acceptance",
    changedBy: actor.id,
    changedByRole: "umkm",
    changedByName: order.umkmName,
    note: "Pesanan dibuat dan brief pekerjaan dikirim.",
  });

  const notif = makeNotification(r, {
    userId: service.studentId,
    title: "Pesanan Baru Masuk",
    message: `${order.umkmName} memesan "${service.title}" (${code}).`,
    link: `/dashboard/mahasiswa/pesanan/${orderId}`,
    createdBy: actor.id,
  });

  await r.batch([
    { type: "set", col: COLLECTIONS.orders, id: orderId, data: order },
    { type: "set", col: COLLECTIONS.orderBriefs, id: orderId, data: brief },
    { type: "set", col: COLLECTIONS.orderStatusHistory, id: history.id, data: history },
    { type: "set", col: COLLECTIONS.notifications, id: notif.id, data: notif },
  ]);

  return order;
}

/* ==================== KONFIRMASI MAHASISWA ==================== */

export async function acceptOrder(actor: AppUser, orderId: string, note = "Pesanan diterima."): Promise<Order> {
  assertRole(actor, ["student"]);

  if (shouldUseServerApi()) {
    const res = await apiRequest<{ order: Order }>(`/api/orders/${encodeURIComponent(orderId)}/accept`, {
      method: "POST",
      body: { note },
    });
    return res.order;
  }

  const r = getRepo();
  const order = await r.get<Order>(COLLECTIONS.orders, orderId);
  if (!order) throw new Error("Pesanan tidak ditemukan.");
  if (order.studentId !== actor.id) throw new AuthorizationError("Pesanan ini bukan milik Anda.");

  assertTransition(order.status, "accepted", "student");
  assertTransition("accepted", "waiting_dp_proof", "system");

  const now = nowISO();
  const h1 = makeHistory(r, {
    orderId,
    umkmId: order.umkmId,
    studentId: order.studentId,
    fromStatus: order.status,
    toStatus: "accepted",
    changedBy: actor.id,
    changedByRole: "student",
    changedByName: actor.displayName,
    note: note.trim() || "Pesanan diterima oleh mahasiswa.",
  });

  const h2 = makeHistory(r, {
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

  const notif = makeNotification(r, {
    userId: order.umkmId,
    title: "Pesanan Diterima — Unggah Bukti DP Simulasi",
    message: `${actor.displayName} menerima pesanan ${order.code}. Silakan unggah bukti DP simulasi.`,
    link: `/dashboard/umkm/pesanan/${orderId}`,
    createdBy: actor.id,
  });

  const patch: Partial<Order> = {
    status: "waiting_dp_proof",
    acceptedAt: now,
    lastStatusNote: h2.note,
    updatedAt: now,
  };

  await r.batch([
    { type: "update", col: COLLECTIONS.orders, id: orderId, data: patch },
    { type: "set", col: COLLECTIONS.orderStatusHistory, id: h1.id, data: h1 },
    { type: "set", col: COLLECTIONS.orderStatusHistory, id: h2.id, data: h2 },
    { type: "set", col: COLLECTIONS.notifications, id: notif.id, data: notif },
  ]);

  return { ...order, ...patch };
}

export async function rejectOrder(actor: AppUser, orderId: string, reason: string): Promise<Order> {
  assertRole(actor, ["student"]);
  const cleanReason = reason.trim();
  if (cleanReason.length < 5) throw new Error("Berikan alasan penolakan minimal 5 karakter.");

  if (shouldUseServerApi()) {
    const res = await apiRequest<{ order: Order }>(`/api/orders/${encodeURIComponent(orderId)}/reject`, {
      method: "POST",
      body: { reason: cleanReason },
    });
    return res.order;
  }

  const r = getRepo();
  const order = await r.get<Order>(COLLECTIONS.orders, orderId);
  if (!order) throw new Error("Pesanan tidak ditemukan.");
  if (order.studentId !== actor.id) throw new AuthorizationError("Pesanan ini bukan milik Anda.");

  assertTransition(order.status, "rejected", "student");

  const now = nowISO();
  const h = makeHistory(r, {
    orderId,
    umkmId: order.umkmId,
    studentId: order.studentId,
    fromStatus: order.status,
    toStatus: "rejected",
    changedBy: actor.id,
    changedByRole: "student",
    changedByName: actor.displayName,
    note: cleanReason,
  });

  const notif = makeNotification(r, {
    userId: order.umkmId,
    title: "Pesanan Ditolak",
    message: `${actor.displayName} menolak pesanan ${order.code}. Alasan: ${cleanReason}`,
    link: `/dashboard/umkm/pesanan/${orderId}`,
    createdBy: actor.id,
  });

  const patch: Partial<Order> = {
    status: "rejected",
    commissionStatus: "cancelled",
    lastStatusNote: cleanReason,
    updatedAt: now,
  };

  await r.batch([
    { type: "update", col: COLLECTIONS.orders, id: orderId, data: patch },
    { type: "set", col: COLLECTIONS.orderStatusHistory, id: h.id, data: h },
    { type: "set", col: COLLECTIONS.notifications, id: notif.id, data: notif },
  ]);

  return { ...order, ...patch };
}

export async function cancelOrder(actor: AppUser, orderId: string, reason: string): Promise<Order> {
  assertRole(actor, ["umkm", "admin"]);
  const cleanReason = reason.trim();
  if (cleanReason.length < 5) throw new Error("Berikan alasan pembatalan minimal 5 karakter.");

  if (shouldUseServerApi()) {
    const res = await apiRequest<{ order: Order }>(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: "POST",
      body: { reason: cleanReason },
    });
    return res.order;
  }

  const r = getRepo();
  const order = await r.get<Order>(COLLECTIONS.orders, orderId);
  if (!order) throw new Error("Pesanan tidak ditemukan.");
  if (actor.role === "umkm" && order.umkmId !== actor.id) {
    throw new AuthorizationError("Anda tidak berhak membatalkan pesanan ini.");
  }

  assertTransition(order.status, "cancelled", actor.role);

  const now = nowISO();
  const h = makeHistory(r, {
    orderId,
    umkmId: order.umkmId,
    studentId: order.studentId,
    fromStatus: order.status,
    toStatus: "cancelled",
    changedBy: actor.id,
    changedByRole: actor.role,
    changedByName: actor.displayName,
    note: cleanReason,
  });

  const ops: BatchOp[] = [
    {
      type: "update",
      col: COLLECTIONS.orders,
      id: orderId,
      data: {
        status: "cancelled",
        cancelledAt: now,
        commissionStatus: "cancelled",
        lastStatusNote: cleanReason,
        updatedAt: now,
      },
    },
    { type: "set", col: COLLECTIONS.orderStatusHistory, id: h.id, data: h },
  ];

  if (actor.role === "admin") {
    const log = makeAdminLog(r, actor, {
      action: "cancel_order",
      targetType: "orders",
      targetId: orderId,
      details: `Membatalkan pesanan ${order.code}: ${cleanReason} (komisi batal = Rp0).`,
    });
    ops.push({ type: "set", col: COLLECTIONS.adminLogs, id: log.id, data: log });
    for (const targetUid of [order.umkmId, order.studentId]) {
      const n = makeNotification(r, {
        userId: targetUid,
        title: "Pesanan Dibatalkan oleh Admin",
        message: `Pesanan ${order.code} dibatalkan. Catatan: ${cleanReason}`,
        link: targetUid === order.umkmId ? `/dashboard/umkm/pesanan/${orderId}` : `/dashboard/mahasiswa/pesanan/${orderId}`,
        createdBy: actor.id,
      });
      ops.push({ type: "set", col: COLLECTIONS.notifications, id: n.id, data: n });
    }
  } else {
    const n = makeNotification(r, {
      userId: order.studentId,
      title: "Pesanan Dibatalkan UMKM",
      message: `${order.umkmName} membatalkan pesanan ${order.code}. Alasan: ${cleanReason}`,
      link: `/dashboard/mahasiswa/pesanan/${orderId}`,
      createdBy: actor.id,
    });
    ops.push({ type: "set", col: COLLECTIONS.notifications, id: n.id, data: n });
  }

  await r.batch(ops);
  return {
    ...order,
    status: "cancelled",
    cancelledAt: now,
    commissionStatus: "cancelled",
    lastStatusNote: cleanReason,
    updatedAt: now,
  };
}

/* ==================== SIMULASI PEMBAYARAN DP ==================== */

export async function submitPaymentProof(
  actor: AppUser,
  orderId: string,
  input: { method: PaymentMethod; senderName: string; proof: Attachment },
): Promise<PaymentSimulation> {
  assertRole(actor, ["umkm"]);
  const v = validate(paymentProofSchema, input);
  if (!v.ok) throw new Error(v.message);

  if (shouldUseServerApi()) {
    const res = await apiRequest<{ payment: PaymentSimulation }>(
      `/api/orders/${encodeURIComponent(orderId)}/payment-proof`,
      {
        method: "POST",
        body: v.data,
      },
    );
    return res.payment;
  }

  const r = getRepo();
  const order = await r.get<Order>(COLLECTIONS.orders, orderId);
  if (!order) throw new Error("Pesanan tidak ditemukan.");
  if (order.umkmId !== actor.id) throw new AuthorizationError("Pesanan ini bukan milik Anda.");

  assertTransition(order.status, "payment_verification", "umkm");

  const now = nowISO();
  const paymentId = r.newId(COLLECTIONS.paymentSimulations);
  const payment: PaymentSimulation = {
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

  const h = makeHistory(r, {
    orderId,
    umkmId: order.umkmId,
    studentId: order.studentId,
    fromStatus: order.status,
    toStatus: "payment_verification",
    changedBy: actor.id,
    changedByRole: "umkm",
    changedByName: actor.displayName,
    note: `Bukti pembayaran DP simulasi diunggah atas nama ${v.data.senderName}.`,
  });

  let admins: AppUser[] = [];
  try {
    admins = await r.list<AppUser>(COLLECTIONS.users, { where: [["role", "==", "admin"]] });
  } catch {
    // Di mode Firestore live, non-admin tidak dapat membaca koleksi users; admin melihat antrean pembayaran langsung di dashboard.
    admins = [];
  }
  const ops: BatchOp[] = [
    { type: "set", col: COLLECTIONS.paymentSimulations, id: paymentId, data: payment },
    {
      type: "update",
      col: COLLECTIONS.orders,
      id: orderId,
      data: {
        status: "payment_verification",
        paymentStatus: "pending",
        lastStatusNote: h.note,
        updatedAt: now,
      },
    },
    { type: "set", col: COLLECTIONS.orderStatusHistory, id: h.id, data: h },
    ...admins.map((adm) => {
      const n = makeNotification(r, {
        userId: adm.id,
        title: "Verifikasi Pembayaran Simulasi",
        message: `Bukti DP simulasi pesanan ${order.code} siap diperiksa.`,
        link: "/dashboard/admin/pembayaran",
        createdBy: actor.id,
      });
      return { type: "set" as const, col: COLLECTIONS.notifications, id: n.id, data: n };
    }),
  ];

  await r.batch(ops);
  return payment;
}

export async function verifyPayment(
  actor: AppUser,
  paymentId: string,
  decision: "approved" | "rejected",
  note: string,
): Promise<PaymentSimulation> {
  assertRole(actor, ["admin"]);
  const cleanNote = note.trim();
  if (decision === "rejected" && cleanNote.length < 5) {
    throw new Error("Berikan alasan penolakan bukti pembayaran minimal 5 karakter.");
  }

  if (shouldUseServerApi()) {
    const res = await apiRequest<{ payment: PaymentSimulation }>(
      `/api/admin/payments/${encodeURIComponent(paymentId)}/verify`,
      {
        method: "POST",
        body: { decision, note: cleanNote },
      },
    );
    return res.payment;
  }

  const r = getRepo();
  const payment = await r.get<PaymentSimulation>(COLLECTIONS.paymentSimulations, paymentId);
  if (!payment) throw new Error("Data pembayaran simulasi tidak ditemukan.");
  if (payment.status !== "pending") throw new Error("Pembayaran ini sudah diverifikasi sebelumnya.");

  const order = await r.get<Order>(COLLECTIONS.orders, payment.orderId);
  if (!order) throw new Error("Pesanan terkait tidak ditemukan.");

  const nextStatus = decision === "approved" ? "in_progress" : "waiting_dp_proof";
  assertTransition(order.status, nextStatus, "admin");

  const now = nowISO();
  const finalNote =
    cleanNote || (decision === "approved" ? "Bukti pembayaran DP simulasi disetujui." : "Bukti pembayaran ditolak.");

  const h = makeHistory(r, {
    orderId: order.id,
    umkmId: order.umkmId,
    studentId: order.studentId,
    fromStatus: order.status,
    toStatus: nextStatus,
    changedBy: actor.id,
    changedByRole: "admin",
    changedByName: actor.displayName,
    note: finalNote,
  });

  const log = makeAdminLog(r, actor, {
    action: "verify_payment",
    targetType: "payment_simulations",
    targetId: paymentId,
    details: `${decision === "approved" ? "Menyetujui" : "Menolak"} DP simulasi pesanan ${order.code}: ${finalNote}`,
  });

  const notifUmkm = makeNotification(r, {
    userId: order.umkmId,
    title: decision === "approved" ? "Pembayaran DP Simulasi Disetujui" : "Pembayaran DP Simulasi Ditolak",
    message:
      decision === "approved"
        ? `Pembayaran DP simulasi untuk ${order.code} disetujui. Pekerjaan dimulai.`
        : `Bukti DP simulasi untuk ${order.code} ditolak (${finalNote}). Silakan unggah ulang.`,
    link: `/dashboard/umkm/pesanan/${order.id}`,
    createdBy: actor.id,
  });

  const ops: BatchOp[] = [
    {
      type: "update",
      col: COLLECTIONS.paymentSimulations,
      id: paymentId,
      data: {
        status: decision,
        reviewedBy: actor.id,
        reviewedByName: actor.displayName,
        reviewedAt: now,
        reviewNote: finalNote,
        updatedAt: now,
      },
    },
    {
      type: "update",
      col: COLLECTIONS.orders,
      id: order.id,
      data: {
        status: nextStatus,
        paymentStatus: decision,
        ...(decision === "approved" ? { startedAt: now } : {}),
        lastStatusNote: finalNote,
        updatedAt: now,
      },
    },
    { type: "set", col: COLLECTIONS.orderStatusHistory, id: h.id, data: h },
    { type: "set", col: COLLECTIONS.adminLogs, id: log.id, data: log },
    { type: "set", col: COLLECTIONS.notifications, id: notifUmkm.id, data: notifUmkm },
  ];

  if (decision === "approved") {
    const notifStudent = makeNotification(r, {
      userId: order.studentId,
      title: "DP Simulasi Disetujui — Mulai Pengerjaan",
      message: `Pembayaran DP simulasi pesanan ${order.code} disetujui Admin. Anda dapat mulai mengerjakan.`,
      link: `/dashboard/mahasiswa/pesanan/${order.id}`,
      createdBy: actor.id,
    });
    ops.push({ type: "set", col: COLLECTIONS.notifications, id: notifStudent.id, data: notifStudent });
  }

  await r.batch(ops);
  return {
    ...payment,
    status: decision,
    reviewedBy: actor.id,
    reviewedByName: actor.displayName,
    reviewedAt: now,
    reviewNote: finalNote,
    updatedAt: now,
  };
}

/* ==================== DELIVERABLE, REVISI, SELESAI & ULASAN ==================== */

export async function uploadDeliverable(
  actor: AppUser,
  orderId: string,
  input: { files: Attachment[]; note: string },
): Promise<Deliverable> {
  assertRole(actor, ["student"]);
  const v = validate(deliverableSchema, input);
  if (!v.ok) throw new Error(v.message);

  if (shouldUseServerApi()) {
    const res = await apiRequest<{ deliverable: Deliverable }>(
      `/api/orders/${encodeURIComponent(orderId)}/deliverables`,
      {
        method: "POST",
        body: v.data,
      },
    );
    return res.deliverable;
  }

  const r = getRepo();
  const order = await r.get<Order>(COLLECTIONS.orders, orderId);
  if (!order) throw new Error("Pesanan tidak ditemukan.");
  if (order.studentId !== actor.id) throw new AuthorizationError("Pesanan ini bukan milik Anda.");

  assertTransition(order.status, "submitted_for_review", "student");

  const now = nowISO();
  const deliverableId = r.newId(COLLECTIONS.deliverables);
  const version = order.deliverableCount + 1;
  const deliverable: Deliverable = {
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

  const openRevisions = await r.list<Revision>(COLLECTIONS.revisions, {
    where: [
      ["orderId", "==", orderId],
      ["status", "==", "open"],
    ],
  });

  const h = makeHistory(r, {
    orderId,
    umkmId: order.umkmId,
    studentId: order.studentId,
    fromStatus: order.status,
    toStatus: "submitted_for_review",
    changedBy: actor.id,
    changedByRole: "student",
    changedByName: actor.displayName,
    note: `Hasil pekerjaan versi ${version} dikirim untuk ditinjau.`,
  });

  const notif = makeNotification(r, {
    userId: order.umkmId,
    title: `Hasil Pekerjaan v${version} Dikirim`,
    message: `${actor.displayName} mengunggah hasil pekerjaan untuk ${order.code}. Silakan tinjau.`,
    link: `/dashboard/umkm/pesanan/${orderId}`,
    createdBy: actor.id,
  });

  const ops: BatchOp[] = [
    { type: "set", col: COLLECTIONS.deliverables, id: deliverableId, data: deliverable },
    {
      type: "update",
      col: COLLECTIONS.orders,
      id: orderId,
      data: {
        status: "submitted_for_review",
        deliverableCount: version,
        lastStatusNote: h.note,
        updatedAt: now,
      },
    },
    ...openRevisions.map((rev) => ({
      type: "update" as const,
      col: COLLECTIONS.revisions,
      id: rev.id,
      data: { status: "resolved", resolvedDeliverableId: deliverableId, resolvedAt: now, updatedAt: now },
    })),
    { type: "set", col: COLLECTIONS.orderStatusHistory, id: h.id, data: h },
    { type: "set", col: COLLECTIONS.notifications, id: notif.id, data: notif },
  ];

  await r.batch(ops);
  return deliverable;
}

export async function requestRevision(
  actor: AppUser,
  orderId: string,
  input: { note: string; attachments?: Attachment[] },
): Promise<Revision> {
  assertRole(actor, ["umkm"]);
  const v = validate(revisionRequestSchema, { note: input.note, attachments: input.attachments ?? [] });
  if (!v.ok) throw new Error(v.message);

  if (shouldUseServerApi()) {
    const res = await apiRequest<{ revision: Revision }>(
      `/api/orders/${encodeURIComponent(orderId)}/revisions`,
      {
        method: "POST",
        body: v.data,
      },
    );
    return res.revision;
  }

  const r = getRepo();
  const order = await r.get<Order>(COLLECTIONS.orders, orderId);
  if (!order) throw new Error("Pesanan tidak ditemukan.");
  if (order.umkmId !== actor.id) throw new AuthorizationError("Pesanan ini bukan milik Anda.");

  assertTransition(order.status, "revision_requested", "umkm");

  if (order.revisionsUsed >= order.revisionLimit) {
    throw new Error(
      `Batas revisi paket (${order.revisionLimit} kali) telah habis. Tidak dapat mengajukan revisi tambahan.`,
    );
  }

  const now = nowISO();
  const nextCount = order.revisionsUsed + 1;
  const revId = r.newId(COLLECTIONS.revisions);
  const revision: Revision = {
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

  const h = makeHistory(r, {
    orderId,
    umkmId: order.umkmId,
    studentId: order.studentId,
    fromStatus: order.status,
    toStatus: "revision_requested",
    changedBy: actor.id,
    changedByRole: "umkm",
    changedByName: actor.displayName,
    note: `Revisi #${nextCount}/${order.revisionLimit}: ${v.data.note}`,
  });

  const notif = makeNotification(r, {
    userId: order.studentId,
    title: `Permintaan Revisi #${nextCount}`,
    message: `${order.umkmName} meminta revisi untuk pesanan ${order.code}.`,
    link: `/dashboard/mahasiswa/pesanan/${orderId}`,
    createdBy: actor.id,
  });

  await r.batch([
    { type: "set", col: COLLECTIONS.revisions, id: revId, data: revision },
    {
      type: "update",
      col: COLLECTIONS.orders,
      id: orderId,
      data: {
        status: "revision_requested",
        revisionsUsed: nextCount,
        lastStatusNote: h.note,
        updatedAt: now,
      },
    },
    { type: "set", col: COLLECTIONS.orderStatusHistory, id: h.id, data: h },
    { type: "set", col: COLLECTIONS.notifications, id: notif.id, data: notif },
  ]);

  return revision;
}

export async function completeOrder(actor: AppUser, orderId: string, note = ""): Promise<Order> {
  assertRole(actor, ["umkm", "admin"]);

  if (shouldUseServerApi()) {
    const res = await apiRequest<{ order: Order }>(`/api/orders/${encodeURIComponent(orderId)}/complete`, {
      method: "POST",
      body: { note },
    });
    return res.order;
  }

  const r = getRepo();
  const order = await r.get<Order>(COLLECTIONS.orders, orderId);
  if (!order) throw new Error("Pesanan tidak ditemukan.");
  if (actor.role === "umkm" && order.umkmId !== actor.id) {
    throw new AuthorizationError("Pesanan ini bukan milik Anda.");
  }

  const existingEntry = await r.get<CommissionEntry>(COLLECTIONS.commissionEntries, orderId);
  if (order.status === "completed" || existingEntry) {
    throw new Error("Pesanan ini sudah dikonfirmasi selesai dan komisi telah dicatat sebelumnya.");
  }

  assertTransition(order.status, "completed", actor.role);

  const now = nowISO();
  const finalNote =
    note.trim() ||
    (actor.role === "admin"
      ? "Pekerjaan dikonfirmasi selesai oleh Admin."
      : "Pekerjaan dikonfirmasi selesai oleh UMKM.");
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
    confirmedBy: actor.id,
    confirmedByRole: actor.role === "admin" ? "admin" : "umkm",
    earnedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  const h = makeHistory(r, {
    orderId,
    umkmId: order.umkmId,
    studentId: order.studentId,
    fromStatus: order.status,
    toStatus: "completed",
    changedBy: actor.id,
    changedByRole: actor.role,
    changedByName: actor.displayName,
    note: finalNote,
  });

  const notif = makeNotification(r, {
    userId: order.studentId,
    title: "Pesanan Dikonfirmasi Selesai",
    message: `${actor.role === "admin" ? "Admin" : order.umkmName} mengonfirmasi pesanan ${order.code} telah selesai.`,
    link: `/dashboard/mahasiswa/pesanan/${orderId}`,
    createdBy: actor.id,
  });

  const patch: Partial<Order> = {
    status: "completed",
    completedAt: now,
    commissionStatus: "earned",
    commissionEarnedAt: now,
    lastStatusNote: finalNote,
    updatedAt: now,
  };

  const ops: BatchOp[] = [
    { type: "update", col: COLLECTIONS.orders, id: orderId, data: patch },
    { type: "set", col: COLLECTIONS.commissionEntries, id: orderId, data: entry },
    { type: "set", col: COLLECTIONS.orderStatusHistory, id: h.id, data: h },
    { type: "set", col: COLLECTIONS.notifications, id: notif.id, data: notif },
  ];

  if (actor.role === "admin") {
    const notifUmkm = makeNotification(r, {
      userId: order.umkmId,
      title: "Pesanan Dikonfirmasi Selesai oleh Admin",
      message: `Admin mengonfirmasi pesanan ${order.code} telah selesai.`,
      link: `/dashboard/umkm/pesanan/${orderId}`,
      createdBy: actor.id,
    });
    const log = makeAdminLog(r, actor, {
      action: "complete_order",
      targetType: "orders",
      targetId: orderId,
      details: `Mengonfirmasi selesai pesanan ${order.code} (komisi diperoleh: Rp${entry.commissionAmount.toLocaleString("id-ID")}).`,
    });
    ops.push(
      { type: "set", col: COLLECTIONS.notifications, id: notifUmkm.id, data: notifUmkm },
      { type: "set", col: COLLECTIONS.adminLogs, id: log.id, data: log },
    );
  }

  await r.batch(ops);

  return { ...order, ...patch };
}

export async function submitReview(
  actor: AppUser,
  orderId: string,
  input: { rating: number; comment: string },
): Promise<Review> {
  assertRole(actor, ["umkm"]);
  const v = validate(reviewSchema, input);
  if (!v.ok) throw new Error(v.message);

  if (shouldUseServerApi()) {
    const res = await apiRequest<{ review: Review }>(`/api/orders/${encodeURIComponent(orderId)}/review`, {
      method: "POST",
      body: v.data,
    });
    return res.review;
  }

  const r = getRepo();
  const order = await r.get<Order>(COLLECTIONS.orders, orderId);
  if (!order) throw new Error("Pesanan tidak ditemukan.");
  if (order.umkmId !== actor.id) throw new AuthorizationError("Pesanan ini bukan milik Anda.");
  if (order.status !== "completed") {
    throw new Error("Ulasan hanya dapat diberikan setelah pesanan dikonfirmasi selesai.");
  }
  const existing = await r.get<Review>(COLLECTIONS.reviews, orderId);
  if (existing || order.reviewed) {
    throw new Error("Pesanan ini sudah memiliki ulasan.");
  }

  const now = nowISO();
  const review: Review = {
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

  const notif = makeNotification(r, {
    userId: order.studentId,
    title: "Ulasan Baru Diterima",
    message: `${order.umkmName} memberi rating ${v.data.rating}/5 untuk pesanan ${order.code}.`,
    link: "/dashboard/mahasiswa/ulasan",
    createdBy: actor.id,
  });

  await r.batch([
    { type: "set", col: COLLECTIONS.reviews, id: orderId, data: review },
    { type: "update", col: COLLECTIONS.orders, id: orderId, data: { reviewed: true, updatedAt: now } },
    { type: "set", col: COLLECTIONS.notifications, id: notif.id, data: notif },
  ]);

  return review;
}

/* ==================== QUERY HELPERS ==================== */

export async function listOrdersForUmkm(actor: AppUser): Promise<Order[]> {
  assertRole(actor, ["umkm"]);
  const items = await getRepo().list<Order>(COLLECTIONS.orders, { where: [["umkmId", "==", actor.id]] });
  return sortByDateDesc(items);
}

export async function listOrdersForStudent(actor: AppUser): Promise<Order[]> {
  assertRole(actor, ["student"]);
  const items = await getRepo().list<Order>(COLLECTIONS.orders, { where: [["studentId", "==", actor.id]] });
  return sortByDateDesc(items);
}

export async function listAllOrders(actor: AppUser): Promise<Order[]> {
  assertRole(actor, ["admin"]);
  const items = await getRepo().list<Order>(COLLECTIONS.orders);
  return sortByDateDesc(items);
}

export async function getOrderDetail(actor: AppUser, orderId: string): Promise<OrderFullDetail | null> {
  assertActiveUser(actor);
  const r = getRepo();
  const order = await r.get<Order>(COLLECTIONS.orders, orderId);
  if (!order) return null;

  const isParticipant = order.umkmId === actor.id || order.studentId === actor.id || actor.role === "admin";
  if (!isParticipant) {
    throw new AuthorizationError("Akses ditolak: Anda bukan peserta pesanan ini.");
  }

  const participantFilter: Array<[string, "==", unknown]> =
    actor.role === "umkm"
      ? [["umkmId", "==", actor.id]]
      : actor.role === "student"
        ? [["studentId", "==", actor.id]]
        : [];

  const canReadCommission = actor.role === "admin" || (actor.role === "student" && order.studentId === actor.id);

  const [brief, history, payments, deliverables, revisions, review, commissionEntry, commissionAdjustments] =
    await Promise.all([
      r.get<OrderBrief>(COLLECTIONS.orderBriefs, orderId),
      r.list<OrderStatusHistory>(COLLECTIONS.orderStatusHistory, {
        where: [["orderId", "==", orderId], ...participantFilter],
      }),
      r.list<PaymentSimulation>(COLLECTIONS.paymentSimulations, {
        where: [["orderId", "==", orderId], ...participantFilter],
      }),
      r.list<Deliverable>(COLLECTIONS.deliverables, {
        where: [["orderId", "==", orderId], ...participantFilter],
      }),
      r.list<Revision>(COLLECTIONS.revisions, {
        where: [["orderId", "==", orderId], ...participantFilter],
      }),
      r.get<Review>(COLLECTIONS.reviews, orderId),
      canReadCommission
        ? r.get<CommissionEntry>(COLLECTIONS.commissionEntries, orderId).catch(() => null)
        : Promise.resolve(null),
      canReadCommission
        ? r
            .list<CommissionAdjustment>(COLLECTIONS.commissionAdjustments, {
              where:
                actor.role === "student"
                  ? [
                      ["orderId", "==", orderId],
                      ["studentId", "==", actor.id],
                    ]
                  : [["orderId", "==", orderId]],
            })
            .catch(() => [])
        : Promise.resolve([]),
    ]);

  return {
    order,
    brief,
    history: [...history].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    payments: sortByDateDesc(payments),
    deliverables: [...deliverables].sort((a, b) => b.version - a.version),
    revisions: [...revisions].sort((a, b) => b.revisionNumber - a.revisionNumber),
    review,
    commissionEntry,
    commissionAdjustments: sortByDateDesc(commissionAdjustments),
  };
}

export async function listPaymentsForUmkm(actor: AppUser): Promise<PaymentSimulation[]> {
  assertRole(actor, ["umkm"]);
  const items = await getRepo().list<PaymentSimulation>(COLLECTIONS.paymentSimulations, {
    where: [["umkmId", "==", actor.id]],
  });
  return sortByDateDesc(items);
}

export async function listAllPayments(actor: AppUser): Promise<PaymentSimulation[]> {
  assertRole(actor, ["admin"]);
  const items = await getRepo().list<PaymentSimulation>(COLLECTIONS.paymentSimulations);
  return sortByDateDesc(items);
}

export async function listReviewsForUmkm(actor: AppUser): Promise<Review[]> {
  assertRole(actor, ["umkm"]);
  const items = await getRepo().list<Review>(COLLECTIONS.reviews, { where: [["umkmId", "==", actor.id]] });
  return sortByDateDesc(items);
}

export async function listReviewsForStudent(actor: AppUser): Promise<Review[]> {
  assertRole(actor, ["student"]);
  const items = await getRepo().list<Review>(COLLECTIONS.reviews, { where: [["studentId", "==", actor.id]] });
  return sortByDateDesc(items);
}
