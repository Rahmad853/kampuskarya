import test from "node:test";
import assert from "node:assert/strict";
import { setRepoOverride } from "../src/data/runtime";
import type { BatchOp, ListOptions, Repository } from "../src/data/types";
import { buildDemoSeed } from "../src/data/demo/seed";
import { ALL_COLLECTIONS, COLLECTIONS } from "../src/lib/collections";
import {
  buildOrderCommissionSnapshot,
  calculateCommission,
  CommissionValidationError,
  DEFAULT_GLOBAL_COMMISSION_RULE,
  resolveApplicableRule,
  resolveOrderCommission,
  type CommissionRuleSpec,
} from "../src/lib/commission";
import {
  handleCancelOrder,
  handleCompleteOrder,
  handleCreateOrder,
  handleDeleteCommissionRule,
  handleGetCommissionReport,
  handleGetCommissionRules,
  handleRecordCommissionRefund,
  handleRejectOrder,
  handleSaveCommissionRule,
  handleSimulateCommission,
  HttpAppError,
  type CommissionHandlerDeps,
  type CommissionServerStore,
} from "../src/lib/server/commission-handlers";
import { HttpAuthError, type AuthenticatedActor } from "../src/lib/server/auth";
import { createMemoryRateLimiter } from "../src/lib/server/rate-limit";
import { assertTransition } from "../src/lib/order-status";
import {
  deleteCommissionRule,
  getCommissionReport,
  getCommissionRules,
  recordCommissionRefund,
  saveCommissionRule,
} from "../src/services/commission.service";
import {
  acceptOrder,
  cancelOrder,
  completeOrder,
  createOrderWithBrief,
  rejectOrder,
  requestRevision,
  submitPaymentProof,
  uploadDeliverable,
  verifyPayment,
} from "../src/services/order.service";
import type {
  AdminLog,
  AppNotification,
  AppUser,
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
} from "../src/types";

function makeRule(overrides: Partial<CommissionRuleSpec>): CommissionRuleSpec {
  return {
    ...DEFAULT_GLOBAL_COMMISSION_RULE,
    ...overrides,
  };
}

function createMemoryRepo(): Repository {
  const db: Record<string, Record<string, Record<string, unknown>>> = {};
  for (const col of ALL_COLLECTIONS) db[col] = {};
  const seed = buildDemoSeed();
  for (const [col, docs] of Object.entries(seed.collections)) {
    for (const d of docs as Array<{ id: string }>) {
      db[col][d.id] = JSON.parse(JSON.stringify(d));
    }
  }
  let seq = 1;
  const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
  const matches = (doc: Record<string, unknown>, opt?: ListOptions) =>
    (opt?.where ?? []).every(([f, op, v]) => {
      const val = doc[f];
      if (op === "==") return val === v;
      if (op === "!=") return val !== v;
      if (op === "in") return Array.isArray(v) && v.includes(val);
      if (op === "array-contains") return Array.isArray(val) && val.includes(v);
      return false;
    });

  return {
    newId: (col) => `${col}-t-${seq++}`,
    async get<T>(col: string, id: string) {
      return (db[col]?.[id] ? clone(db[col][id]) : null) as T | null;
    },
    async list<T>(col: string, opt?: ListOptions) {
      return Object.values(db[col] ?? {})
        .filter((d) => matches(d, opt))
        .map((d) => clone(d)) as T[];
    },
    async set(col, id, data) {
      db[col][id] = clone(data) as Record<string, unknown>;
    },
    async update(col, id, data) {
      if (!db[col][id]) throw new Error(`Not found ${col}/${id}`);
      db[col][id] = { ...db[col][id], ...(clone(data) as Record<string, unknown>) };
    },
    async remove(col, id) {
      delete db[col][id];
    },
    async batch(ops: BatchOp[]) {
      for (const op of ops) {
        if (op.type === "set") db[op.col][op.id] = clone(op.data) as Record<string, unknown>;
        else if (op.type === "update") {
          if (!db[op.col][op.id]) throw new Error(`Not found ${op.col}/${op.id}`);
          db[op.col][op.id] = { ...db[op.col][op.id], ...(clone(op.data) as Record<string, unknown>) };
        } else delete db[op.col][op.id];
      }
    },
  };
}

function createMemoryServerHarness() {
  const seed = buildDemoSeed();
  const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

  const rules = new Map<string, CommissionRule>();
  const histories: CommissionRuleHistory[] = [];
  const adminLogs: AdminLog[] = [];
  const categories = new Map<string, Category>();
  const services = new Map<string, Service>();
  const students = new Map<string, StudentProfile>();
  const umkms = new Map<string, UmkmProfile>();
  const orders = new Map<string, Order>();
  const briefs = new Map<string, OrderBrief>();
  const orderHistories: OrderStatusHistory[] = [];
  const notifications: AppNotification[] = [];
  const entries = new Map<string, CommissionEntry>();
  const adjustments: CommissionAdjustment[] = [];

  for (const c of seed.collections[COLLECTIONS.categories] as Category[]) categories.set(c.id, clone(c));
  for (const s of seed.collections[COLLECTIONS.services] as Service[]) services.set(s.id, clone(s));
  for (const st of seed.collections[COLLECTIONS.studentProfiles] as StudentProfile[]) students.set(st.id, clone(st));
  for (const u of seed.collections[COLLECTIONS.umkmProfiles] as UmkmProfile[]) umkms.set(u.id, clone(u));
  for (const o of seed.collections[COLLECTIONS.orders] as Order[]) orders.set(o.id, clone(o));
  for (const r of seed.collections[COLLECTIONS.commissionRules] as CommissionRule[]) rules.set(r.id, clone(r));

  const actors: Record<string, AuthenticatedActor> = {
    "tok-admin": { uid: "demo-admin-1", email: "admin@demo.kampuskarya.id", role: "admin", status: "active", displayName: "Admin Demo" },
    "tok-umkm-1": { uid: "demo-umkm-1", email: "kopisamata@demo.kampuskarya.id", role: "umkm", status: "active", displayName: "Kedai Kopi Samata" },
    "tok-umkm-2": { uid: "demo-umkm-2", email: "ayambakar@demo.kampuskarya.id", role: "umkm", status: "active", displayName: "Warung Ayam Bakar" },
    "tok-stu-1": { uid: "demo-student-1", email: "rafi@demo.kampuskarya.id", role: "student", status: "active", displayName: "Rafi Pratama" },
    "tok-stu-2": { uid: "demo-student-2", email: "nadia@demo.kampuskarya.id", role: "student", status: "active", displayName: "Nadia Rahmawati" },
  };

  let seq = 1;
  const store: CommissionServerStore = {
    async listRules() { return [...rules.values()].map(clone); },
    async getRule(id) { return rules.has(id) ? clone(rules.get(id)!) : null; },
    async saveRuleWithAudit(rule, history, log) {
      rules.set(rule.id, clone(rule));
      histories.unshift(clone(history));
      adminLogs.unshift(clone(log));
    },
    async deleteRuleWithAudit(ruleId, history, log) {
      rules.delete(ruleId);
      histories.unshift(clone(history));
      adminLogs.unshift(clone(log));
    },
    async listRuleHistories() { return histories.map(clone); },
    async getCategory(id) { return categories.has(id) ? clone(categories.get(id)!) : null; },
    async listCategories() { return [...categories.values()].map(clone); },
    async getService(id) { return services.has(id) ? clone(services.get(id)!) : null; },
    async getStudentProfile(uid) { return students.has(uid) ? clone(students.get(uid)!) : null; },
    async listStudentProfiles() { return [...students.values()].map(clone); },
    async getUmkmProfile(uid) { return umkms.has(uid) ? clone(umkms.get(uid)!) : null; },
    async getOrder(id) { return orders.has(id) ? clone(orders.get(id)!) : null; },
    async listOrders() { return [...orders.values()].map(clone); },
    async listEntries() { return [...entries.values()].map(clone); },
    async listAdjustments(orderId) {
      return (orderId ? adjustments.filter((a) => a.orderId === orderId) : adjustments).map(clone);
    },
    async createOrderAtomic({ order, brief, history, notification }) {
      orders.set(order.id, clone(order));
      briefs.set(brief.id, clone(brief));
      orderHistories.push(clone(history));
      notifications.push(clone(notification));
    },
    async completeOrderAtomic({ orderId, actor, note, now, newId }) {
      const order = orders.get(orderId);
      if (!order) throw new HttpAppError(404, "Pesanan tidak ditemukan.", "ORDER_NOT_FOUND");
      if (actor.role === "umkm" && order.umkmId !== actor.uid) {
        throw new HttpAppError(403, "Pesanan ini bukan milik Anda.", "FORBIDDEN");
      }
      if (actor.role !== "umkm" && actor.role !== "admin") {
        throw new HttpAppError(403, "Akses ditolak.", "FORBIDDEN");
      }
      if (order.status === "completed" || entries.has(orderId)) {
        throw new HttpAppError(409, "Pesanan sudah dikonfirmasi selesai sebelumnya.", "ALREADY_COMPLETED");
      }
      assertTransition(order.status, "completed", actor.role);
      const resolved = resolveOrderCommission(order);
      const snapshot = resolved.snapshot ?? {
        grossAmount: resolved.grossAmount,
        ruleId: "global",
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
      const updated: Order = {
        ...order,
        status: "completed",
        completedAt: now,
        commissionStatus: "earned",
        commissionEarnedAt: now,
        lastStatusNote: note || "Selesai",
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
      orders.set(orderId, updated);
      entries.set(orderId, entry);
      orderHistories.push({
        id: newId(),
        orderId,
        umkmId: order.umkmId,
        studentId: order.studentId,
        fromStatus: order.status,
        toStatus: "completed",
        changedBy: actor.uid,
        changedByRole: actor.role,
        changedByName: actor.displayName,
        note: note || "Selesai",
        createdAt: now,
        updatedAt: now,
      });
      return { order: clone(updated), entry: clone(entry) };
    },
    async cancelOrderAtomic({ orderId, actor, reason, now }) {
      const order = orders.get(orderId);
      if (!order) throw new HttpAppError(404, "Pesanan tidak ditemukan.", "ORDER_NOT_FOUND");
      if (reason.trim().length < 5) throw new HttpAppError(400, "Alasan minimal 5 karakter.", "INVALID_REASON");
      if (actor.role === "umkm" && order.umkmId !== actor.uid) {
        throw new HttpAppError(403, "Anda tidak berhak membatalkan pesanan ini.", "FORBIDDEN");
      }
      assertTransition(order.status, "cancelled", actor.role);
      const updated: Order = {
        ...order,
        status: "cancelled",
        cancelledAt: now,
        commissionStatus: "cancelled",
        lastStatusNote: reason,
        updatedAt: now,
      };
      orders.set(orderId, updated);
      return clone(updated);
    },
    async rejectOrderAtomic({ orderId, actor, reason, now }) {
      const order = orders.get(orderId);
      if (!order) throw new HttpAppError(404, "Pesanan tidak ditemukan.", "ORDER_NOT_FOUND");
      if (reason.trim().length < 5) throw new HttpAppError(400, "Alasan minimal 5 karakter.", "INVALID_REASON");
      if (actor.role !== "student" || order.studentId !== actor.uid) {
        throw new HttpAppError(403, "Pesanan ini bukan milik Anda.", "FORBIDDEN");
      }
      assertTransition(order.status, "rejected", "student");
      const updated: Order = {
        ...order,
        status: "rejected",
        commissionStatus: "cancelled",
        lastStatusNote: reason,
        updatedAt: now,
      };
      orders.set(orderId, updated);
      return clone(updated);
    },
    async recordRefundCorrectionAtomic({ orderId, actor, reason, now, newId }) {
      const order = orders.get(orderId);
      if (!order) throw new HttpAppError(404, "Pesanan tidak ditemukan.", "ORDER_NOT_FOUND");
      if (order.status !== "completed") {
        throw new HttpAppError(409, "Koreksi refund hanya untuk pesanan selesai.", "ORDER_NOT_COMPLETED");
      }
      if (order.commissionRefunded) {
        throw new HttpAppError(409, "Koreksi refund sudah tercatat sebelumnya.", "ALREADY_REFUNDED");
      }
      const entry = entries.get(orderId) ?? null;
      const resolved = resolveOrderCommission(order);
      const commissionDelta = entry ? -entry.commissionAmount : -resolved.baseCommissionAmount;
      const studentNetDelta = entry ? -entry.studentNetAmount : -resolved.studentNetAmount;
      const adj: CommissionAdjustment = {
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
      const updated: Order = {
        ...order,
        commissionRefunded: true,
        commissionAdjustmentTotal: (order.commissionAdjustmentTotal ?? 0) + commissionDelta,
        updatedAt: now,
      };
      adjustments.unshift(adj);
      orders.set(orderId, updated);
      return { order: clone(updated), adjustment: clone(adj) };
    },
  };

  const deps: CommissionHandlerDeps = {
    async authenticate(request) {
      const hdr = request.headers.get("authorization") ?? "";
      const tok = hdr.startsWith("Bearer ") ? hdr.slice(7).trim() : "";
      const actor = actors[tok];
      if (!actor) throw new HttpAuthError(401, "Autentikasi diperlukan.");
      return actor;
    },
    getStore: () => store,
    rateLimiter: createMemoryRateLimiter(),
    now: () => "2026-12-26T10:00:00.000Z",
    newId: () => `id-${seq++}`,
  };

  return { deps, store, orders, entries, adjustments, histories };
}

function jsonReq(url: string, method: string, token?: string, body?: unknown): Request {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return new Request(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

/* ==================== 1. UNIT TEST ENGINE PERHITUNGAN TUNGGAL ==================== */

test("nilai awal komisi global adalah 0 dan nonaktif (tanpa tarif tertanam di kode)", () => {
  assert.equal(DEFAULT_GLOBAL_COMMISSION_RULE.enabled, false);
  assert.equal(DEFAULT_GLOBAL_COMMISSION_RULE.value, 0);
  const res = calculateCommission(100_000, DEFAULT_GLOBAL_COMMISSION_RULE);
  assert.equal(res.commissionAmount, 0);
  assert.equal(res.studentNetAmount, 100_000);
});

test("perhitungan komisi persentase dan pembulatan Rupiah bilangan bulat", () => {
  const rule = makeRule({ enabled: true, type: "percentage", value: 7.5 });
  // 7.5% dari 45.000 = 3.375
  const r1 = calculateCommission(45_000, rule);
  assert.equal(r1.commissionAmount, 3_375);
  assert.equal(r1.studentNetAmount, 41_625);

  // 3.33% dari 50.000 = 1.665
  const r2 = calculateCommission(50_000, makeRule({ enabled: true, type: "percentage", value: 3.33 }));
  assert.equal(r2.commissionAmount, 1_665);
  assert.equal(r2.studentNetAmount, 48_335);

  // 10% dari 33.335 = 3.333,5 -> Math.round = 3.334 (bilangan bulat Rupiah)
  const r3 = calculateCommission(33_335, makeRule({ enabled: true, type: "percentage", value: 10 }));
  assert.equal(Number.isInteger(r3.commissionAmount), true);
  assert.equal(r3.commissionAmount, 3_334);
  assert.equal(r3.studentNetAmount, 30_001);
});

test("perhitungan komisi nominal tetap (fixed)", () => {
  const rule = makeRule({ enabled: true, type: "fixed", value: 5_000 });
  const res = calculateCommission(75_000, rule);
  assert.equal(res.commissionAmount, 5_000);
  assert.equal(res.studentNetAmount, 70_000);
});

test("komisi minimum dan maksimum opsional diterapkan dengan tepat", () => {
  const rule = makeRule({
    enabled: true,
    type: "percentage",
    value: 10,
    minAmount: 5_000,
    maxAmount: 20_000,
  });

  // 10% dari 35.000 = 3.500 -> naik ke minimum 5.000
  const low = calculateCommission(35_000, rule);
  assert.equal(low.commissionAmount, 5_000);
  assert.equal(low.appliedMinCap, true);
  assert.equal(low.appliedMaxCap, false);
  assert.equal(low.studentNetAmount, 30_000);

  // 10% dari 100.000 = 10.000 -> dalam rentang
  const mid = calculateCommission(100_000, rule);
  assert.equal(mid.commissionAmount, 10_000);
  assert.equal(mid.appliedMinCap, false);
  assert.equal(mid.appliedMaxCap, false);
  assert.equal(mid.studentNetAmount, 90_000);

  // 10% dari 300.000 = 30.000 -> dibatasi maksimum 20.000
  const high = calculateCommission(300_000, rule);
  assert.equal(high.commissionAmount, 20_000);
  assert.equal(high.appliedMinCap, false);
  assert.equal(high.appliedMaxCap, true);
  assert.equal(high.studentNetAmount, 280_000);
});

test("validasi menolak nilai negatif, persentase di luar 0-100, min > max, dan komisi melebihi harga layanan", () => {
  // Harga negatif
  assert.throws(() => calculateCommission(-1000, DEFAULT_GLOBAL_COMMISSION_RULE), CommissionValidationError);

  // Nilai komisi negatif
  assert.throws(
    () => calculateCommission(50_000, makeRule({ enabled: true, type: "percentage", value: -5 })),
    /negatif/i,
  );
  assert.throws(
    () => calculateCommission(50_000, makeRule({ enabled: true, type: "fixed", value: -1000 })),
    /negatif/i,
  );

  // Persentase > 100
  assert.throws(
    () => calculateCommission(50_000, makeRule({ enabled: true, type: "percentage", value: 101 })),
    /0 hingga 100/i,
  );

  // Minimum > Maksimum
  assert.throws(
    () => calculateCommission(50_000, makeRule({ enabled: true, type: "percentage", value: 10, minAmount: 10_000, maxAmount: 5_000 })),
    /lebih kecil dari komisi minimum/i,
  );

  // Nominal tetap melebihi harga layanan
  assert.throws(
    () => calculateCommission(35_000, makeRule({ enabled: true, type: "fixed", value: 40_000 })),
    /melebihi harga layanan/i,
  );

  // Batas minimum melebihi harga layanan
  assert.throws(
    () => calculateCommission(35_000, makeRule({ enabled: true, type: "percentage", value: 10, minAmount: 40_000 })),
    /melebihi harga layanan/i,
  );
});

test("prioritas aturan komisi: layanan > kategori > global (termasuk override nonaktif = Rp0)", () => {
  const globalRule = makeRule({ id: "global", scope: "global", targetId: null, enabled: true, type: "percentage", value: 10 });
  const catRule = makeRule({ id: "category_cat-1", scope: "category", targetId: "cat-1", targetName: "Desain", enabled: true, type: "percentage", value: 7 });
  const svcRule = makeRule({ id: "service_svc-1", scope: "service", targetId: "svc-1", targetName: "Poster", enabled: true, type: "fixed", value: 4_000 });
  const svcExempt = makeRule({ id: "service_svc-free", scope: "service", targetId: "svc-free", targetName: "Promo", enabled: false, type: "percentage", value: 0 });

  const allRules = [globalRule, catRule, svcRule, svcExempt];

  // Layanan mengalahkan kategori & global
  const rSvc = resolveApplicableRule(allRules, { serviceId: "svc-1", categoryId: "cat-1" });
  assert.equal(rSvc.scope, "service");
  assert.equal(calculateCommission(100_000, rSvc).commissionAmount, 4_000);

  // Layanan nonaktif (bebas komisi) tetap mengalahkan kategori & global
  const rExempt = resolveApplicableRule(allRules, { serviceId: "svc-free", categoryId: "cat-1" });
  assert.equal(rExempt.scope, "service");
  assert.equal(calculateCommission(100_000, rExempt).commissionAmount, 0);

  // Kategori mengalahkan global saat tidak ada aturan layanan
  const rCat = resolveApplicableRule(allRules, { serviceId: "svc-other", categoryId: "cat-1" });
  assert.equal(rCat.scope, "category");
  assert.equal(calculateCommission(100_000, rCat).commissionAmount, 7_000);

  // Fallback ke global saat kategori dan layanan tidak punya override
  const rGlob = resolveApplicableRule(allRules, { serviceId: "svc-other", categoryId: "cat-other" });
  assert.equal(rGlob.scope, "global");
  assert.equal(calculateCommission(100_000, rGlob).commissionAmount, 10_000);
});

/* ==================== 2. UNIT TEST SIKLUS PESANAN, REFUND, KONFIRMASI GANDA, & PESANAN LAMA ==================== */

test("siklus komisi penuh: estimasi -> revisi tetap estimasi -> selesai diperoleh 1x -> konfirmasi ganda ditolak -> refund buat catatan koreksi tanpa hapus riwayat", async () => {
  const repo = createMemoryRepo();
  setRepoOverride(repo);

  const admin = (await repo.get<AppUser>(COLLECTIONS.users, "demo-admin-1"))!;
  const umkm = (await repo.get<AppUser>(COLLECTIONS.users, "demo-umkm-1"))!;
  const student = (await repo.get<AppUser>(COLLECTIONS.users, "demo-student-1"))!;

  // Admin aktifkan komisi global 10%
  await saveCommissionRule(admin, {
    scope: "global",
    targetId: null,
    enabled: true,
    type: "percentage",
    value: 10,
    minAmount: null,
    maxAmount: null,
    note: "Uji tarif global 10%",
  });

  // Buat pesanan pada svc-1 paket standard (Rp60.000) -> estimasi komisi Rp6.000, bersih Rp54.000
  const deadline = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
  const created = await createOrderWithBrief(umkm, {
    serviceId: "svc-1",
    packageId: "pkg-svc1-std",
    brief: {
      title: "Poster Uji Komisi",
      serviceType: "Desain Promosi",
      description: "Poster promosi kedai kopi untuk pengujian komisi transaksi.",
      goal: "Promosi akhir pekan",
      references: [],
      referenceLinks: [],
      outputFormat: "PNG HD",
      requiredText: "Diskon 20%",
      colorConcept: "Navy bersih",
      deadline,
    },
  });
  assert.equal(created.totalPrice, 60_000);
  assert.equal(created.commissionStatus, "estimated");
  assert.equal(created.commissionSnapshot?.commissionAmount, 6_000);
  assert.equal(created.commissionSnapshot?.studentNetAmount, 54_000);

  // Admin ubah tarif global menjadi 25% SETELAH pesanan dibuat -> pesanan lama TIDAK boleh berubah!
  await saveCommissionRule(admin, {
    scope: "global",
    targetId: null,
    enabled: true,
    type: "percentage",
    value: 25,
    minAmount: null,
    maxAmount: null,
    note: "Naikkan tarif menjadi 25%",
  });
  const storedAfterRateChange = (await repo.get<Order>(COLLECTIONS.orders, created.id))!;
  assert.equal(storedAfterRateChange.commissionSnapshot?.commissionAmount, 6_000);
  assert.equal(storedAfterRateChange.commissionSnapshot?.ruleValue, 10);

  // Jalankan alur hingga revisi -> komisi tetap "estimated"
  await acceptOrder(student, created.id);
  const pay = await submitPaymentProof(umkm, created.id, {
    method: "simulasi_transfer_bank",
    senderName: "Andi",
    proof: { name: "dp.svg", url: "/demo/bukti-dp-simulasi.svg" },
  });
  await verifyPayment(admin, pay.id, "approved", "Sesuai");
  await uploadDeliverable(student, created.id, {
    files: [{ name: "v1.jpg", url: "/demo/svc-poster-kopi.jpg" }],
    note: "Hasil v1",
  });
  await requestRevision(umkm, created.id, { note: "Perbesar judul promo sedikit lagi ya." });
  const duringRev = (await repo.get<Order>(COLLECTIONS.orders, created.id))!;
  assert.equal(duringRev.status, "revision_requested");
  assert.equal(duringRev.commissionStatus, "estimated");

  // Upload v2 lalu konfirmasi selesai -> komisi menjadi "earned" (Rp6.000, bukan 25%!)
  await uploadDeliverable(student, created.id, {
    files: [{ name: "v2.jpg", url: "/demo/svc-poster-kopi.jpg" }],
    note: "Hasil revisi v2",
  });
  const done = await completeOrder(umkm, created.id);
  assert.equal(done.commissionStatus, "earned");

  const entriesAfterDone = await repo.list<CommissionEntry>(COLLECTIONS.commissionEntries, {
    where: [["orderId", "==", created.id]],
  });
  assert.equal(entriesAfterDone.length, 1);
  assert.equal(entriesAfterDone[0].commissionAmount, 6_000);
  assert.equal(entriesAfterDone[0].studentNetAmount, 54_000);

  // Konfirmasi ganda oleh UMKM atau Admin HARUS DITOLAK & tidak mencatat komisi dua kali
  await assert.rejects(() => completeOrder(umkm, created.id), /sudah dikonfirmasi selesai/i);
  await assert.rejects(() => completeOrder(admin, created.id), /sudah dikonfirmasi selesai/i);
  const entriesAfterDouble = await repo.list<CommissionEntry>(COLLECTIONS.commissionEntries, {
    where: [["orderId", "==", created.id]],
  });
  assert.equal(entriesAfterDouble.length, 1);

  // Refund setelah selesai -> membuat catatan koreksi, TIDAK menghapus commission_entries
  const refundRes = await recordCommissionRefund(admin, {
    orderId: created.id,
    reason: "Kesepakatan pembatalan dan refund penuh setelah selesai.",
  });
  assert.equal(refundRes.adjustment.commissionDelta, -6_000);
  assert.equal(refundRes.adjustment.studentNetDelta, -54_000);
  assert.equal(refundRes.order.commissionRefunded, true);
  assert.equal(refundRes.order.commissionAdjustmentTotal, -6_000);

  // Riwayat commission_entries asli tetap utuh (tidak dihapus)
  const originalEntryStillExists = await repo.get<CommissionEntry>(COLLECTIONS.commissionEntries, created.id);
  assert.ok(originalEntryStillExists);
  assert.equal(originalEntryStillExists.commissionAmount, 6_000);

  // Refund ganda HARUS DITOLAK
  await assert.rejects(
    () => recordCommissionRefund(admin, { orderId: created.id, reason: "Refund kedua yang ilegal" }),
    /sudah tercatat sebelumnya/i,
  );

  // Laporan komisi mencatat earnedGross 6000, refundCorrection -6000, earnedNet 0
  const rep = await getCommissionReport(admin, { studentId: student.id });
  const row = rep.rows.find((r) => r.orderId === created.id);
  assert.ok(row);
  assert.equal(row.baseCommissionAmount, 6_000);
  assert.equal(row.adjustmentTotal, -6_000);
  assert.equal(row.effectiveCommissionAmount, 0);
  assert.equal(row.refunded, true);

  setRepoOverride(null);
});

test("pesanan dibatalkan dan ditolak mengubah komisi menjadi batal (Rp0), pesanan lama dianggap komisi 0", async () => {
  const repo = createMemoryRepo();
  setRepoOverride(repo);

  const admin = (await repo.get<AppUser>(COLLECTIONS.users, "demo-admin-1"))!;
  const umkm = (await repo.get<AppUser>(COLLECTIONS.users, "demo-umkm-1"))!;
  const student = (await repo.get<AppUser>(COLLECTIONS.users, "demo-student-1"))!;

  // Pesanan lama (ord-6 dari seed tanpa commissionSnapshot) -> komisi = 0, bersih = 60.000
  const legacyOrder = (await repo.get<Order>(COLLECTIONS.orders, "ord-6"))!;
  assert.equal(legacyOrder.commissionSnapshot, undefined);
  const resolvedLegacy = resolveOrderCommission(legacyOrder);
  assert.equal(resolvedLegacy.isLegacy, true);
  assert.equal(resolvedLegacy.commissionStatus, "earned");
  assert.equal(resolvedLegacy.effectiveCommissionAmount, 0);
  assert.equal(resolvedLegacy.studentNetAmount, legacyOrder.totalPrice);

  // Aktifkan tarif global 10%
  await saveCommissionRule(admin, {
    scope: "global",
    targetId: null,
    enabled: true,
    type: "percentage",
    value: 10,
    minAmount: null,
    maxAmount: null,
  });

  const deadline = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
  const briefPayload = {
    title: "Brief Batal Uji",
    serviceType: "Desain Promosi",
    description: "Deskripsi minimal lima belas karakter untuk uji pembatalan.",
    goal: "Tujuan uji",
    references: [],
    referenceLinks: [],
    outputFormat: "PNG",
    requiredText: "Promo",
    colorConcept: "Navy",
    deadline,
  };

  // 1. Pesanan dibatalkan -> status komisi "cancelled", nilai komisi 0
  const ordCancel = await createOrderWithBrief(umkm, {
    serviceId: "svc-1",
    packageId: "pkg-svc1-basic",
    brief: briefPayload,
  });
  assert.equal(ordCancel.commissionSnapshot?.commissionAmount, 3_500);
  const cancelled = await cancelOrder(umkm, ordCancel.id, "Berubah pikiran sebelum diproses.");
  const resolvedCancelled = resolveOrderCommission(cancelled);
  assert.equal(resolvedCancelled.commissionStatus, "cancelled");
  assert.equal(resolvedCancelled.effectiveCommissionAmount, 0);
  assert.equal(resolvedCancelled.studentNetAmount, 0);

  // 2. Pesanan ditolak mahasiswa -> status komisi "cancelled", nilai komisi 0
  const ordReject = await createOrderWithBrief(umkm, {
    serviceId: "svc-1",
    packageId: "pkg-svc1-basic",
    brief: briefPayload,
  });
  const rejected = await rejectOrder(student, ordReject.id, "Jadwal pengerjaan minggu ini sudah penuh.");
  const resolvedRejected = resolveOrderCommission(rejected);
  assert.equal(resolvedRejected.commissionStatus, "cancelled");
  assert.equal(resolvedRejected.effectiveCommissionAmount, 0);
  assert.equal(resolvedRejected.studentNetAmount, 0);

  // 3. Cek non-admin ditolak di service layer
  await assert.rejects(
    () =>
      saveCommissionRule(student, {
        scope: "global",
        targetId: null,
        enabled: false,
        type: "percentage",
        value: 0,
        minAmount: null,
        maxAmount: null,
      }),
    /Akses ditolak/i,
  );
  await assert.rejects(() => deleteCommissionRule(umkm, "global"), /Akses ditolak/i);
  await assert.rejects(() => getCommissionReport(student), /Akses ditolak/i);
  await assert.rejects(() => recordCommissionRefund(umkm, { orderId: legacyOrder.id, reason: "Tidak berhak" }), /Akses ditolak/i);

  // Cek riwayat perubahan aturan tercatat
  const bundle = await getCommissionRules(admin, true);
  assert.ok(bundle.histories.length >= 1);

  setRepoOverride(null);
});

/* ==================== 3. SERVER HTTP API HANDLER SECURITY & INTEGRITY TESTS ==================== */

test("HTTP server API komisi: non-admin & unauthenticated ditolak (401/403), Admin sah (200/201), konfirmasi ganda & refund ganda 409", async () => {
  const { deps, orders, entries } = createMemoryServerHarness();

  // 1. Anonim ditolak 401
  const rUnauth = await handleGetCommissionRules(jsonReq("http://localhost/api/commission/rules", "GET"), deps);
  assert.equal(rUnauth.status, 401);

  // 2. Mahasiswa & UMKM ditolak 403 saat mengubah/menghapus aturan, laporan, refund, atau draft simulasi
  const savePayload = {
    scope: "global",
    targetId: null,
    enabled: true,
    type: "percentage",
    value: 10,
    minAmount: 3_000,
    maxAmount: 25_000,
    note: "Aktifkan 10%",
  };
  for (const tok of ["tok-stu-1", "tok-umkm-1"]) {
    const rPut = await handleSaveCommissionRule(
      jsonReq("http://localhost/api/commission/rules", "PUT", tok, savePayload),
      deps,
    );
    assert.equal(rPut.status, 403);

    const rDel = await handleDeleteCommissionRule(
      jsonReq("http://localhost/api/commission/rules?id=category_cat-desain-promosi", "DELETE", tok),
      deps,
    );
    assert.equal(rDel.status, 403);

    const rRep = await handleGetCommissionReport(
      jsonReq("http://localhost/api/admin/commission/report", "GET", tok),
      deps,
    );
    assert.equal(rRep.status, 403);

    const rRef = await handleRecordCommissionRefund(
      jsonReq("http://localhost/api/admin/commission/refund", "POST", tok, { orderId: "ord-6", reason: "Coba refund" }),
      deps,
    );
    assert.equal(rRef.status, 403);

    const rDraftSim = await handleSimulateCommission(
      jsonReq("http://localhost/api/commission/simulate", "POST", tok, {
        grossAmount: 50_000,
        draftRule: { scope: "global", targetId: null, enabled: true, type: "percentage", value: 5 },
      }),
      deps,
    );
    assert.equal(rDraftSim.status, 403);
  }

  // 3. Admin menyimpan aturan global 10% (min 3.000, maks 25.000) -> 200
  const rAdminSave = await handleSaveCommissionRule(
    jsonReq("http://localhost/api/commission/rules", "PUT", "tok-admin", savePayload),
    deps,
  );
  assert.equal(rAdminSave.status, 200);

  // 4. Admin menolak komisi layanan fixed yang melebihi harga paket terkecil (svc-1 paket basic Rp35.000)
  const rTooHigh = await handleSaveCommissionRule(
    jsonReq("http://localhost/api/commission/rules", "PUT", "tok-admin", {
      scope: "service",
      targetId: "svc-1",
      enabled: true,
      type: "fixed",
      value: 50_000,
      minAmount: null,
      maxAmount: null,
    }),
    deps,
  );
  assert.equal(rTooHigh.status, 400);

  // 5. Simulasi server-side untuk Mahasiswa -> 200 dengan perhitungan akurat
  const rSim = await handleSimulateCommission(
    jsonReq("http://localhost/api/commission/simulate", "POST", "tok-stu-1", {
      grossAmount: 100_000,
      categoryId: "cat-desain-promosi",
      serviceId: "svc-1",
    }),
    deps,
  );
  assert.equal(rSim.status, 200);
  const simBody = (await rSim.json()) as { commissionAmount: number; studentNetAmount: number };
  assert.equal(simBody.commissionAmount, 10_000);
  assert.equal(simBody.studentNetAmount, 90_000);

  // 6. UMKM membuat pesanan lewat server -> snapshot komisi dihitung di server
  const deadline = new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10);
  const rCreate = await handleCreateOrder(
    jsonReq("http://localhost/api/orders", "POST", "tok-umkm-1", {
      serviceId: "svc-1",
      packageId: "pkg-svc1-std",
      brief: {
        title: "Poster Server API",
        serviceType: "Desain Promosi",
        description: "Deskripsi minimal lima belas karakter melalui server API.",
        goal: "Promosi produk",
        references: [],
        referenceLinks: [],
        outputFormat: "PNG HD",
        requiredText: "Promo Server",
        colorConcept: "Navy",
        deadline,
      },
    }),
    deps,
  );
  assert.equal(rCreate.status, 201);
  const createdOrder = ((await rCreate.json()) as { order: Order }).order;
  assert.equal(createdOrder.commissionSnapshot?.commissionAmount, 6_000);
  assert.equal(createdOrder.commissionStatus, "estimated");

  // Pindahkan ke submitted_for_review agar siap dikonfirmasi selesai
  orders.set(createdOrder.id, { ...createdOrder, status: "submitted_for_review" });

  // UMKM lain & Mahasiswa ditolak 403 saat mencoba complete
  const rWrongUmkm = await handleCompleteOrder(
    jsonReq(`http://localhost/api/orders/${createdOrder.id}/complete`, "POST", "tok-umkm-2", {}),
    createdOrder.id,
    deps,
  );
  assert.equal(rWrongUmkm.status, 403);

  const rStuComplete = await handleCompleteOrder(
    jsonReq(`http://localhost/api/orders/${createdOrder.id}/complete`, "POST", "tok-stu-1", {}),
    createdOrder.id,
    deps,
  );
  assert.equal(rStuComplete.status, 403);

  // Admin dapat mengonfirmasi selesai -> 200, tercatat tepat 1x
  const rAdminComplete = await handleCompleteOrder(
    jsonReq(`http://localhost/api/orders/${createdOrder.id}/complete`, "POST", "tok-admin", { note: "Diselesaikan Admin" }),
    createdOrder.id,
    deps,
  );
  assert.equal(rAdminComplete.status, 200);
  assert.equal(entries.size, 1);

  // Konfirmasi ganda -> 409
  const rDouble = await handleCompleteOrder(
    jsonReq(`http://localhost/api/orders/${createdOrder.id}/complete`, "POST", "tok-umkm-1", {}),
    createdOrder.id,
    deps,
  );
  assert.equal(rDouble.status, 409);

  // Admin refund -> 201, lalu refund ganda -> 409
  const rRefund = await handleRecordCommissionRefund(
    jsonReq("http://localhost/api/admin/commission/refund", "POST", "tok-admin", {
      orderId: createdOrder.id,
      reason: "Pengembalian dana disetujui setelah selesai.",
    }),
    deps,
  );
  assert.equal(rRefund.status, 201);

  const rRefundDouble = await handleRecordCommissionRefund(
    jsonReq("http://localhost/api/admin/commission/refund", "POST", "tok-admin", {
      orderId: createdOrder.id,
      reason: "Coba refund ulang.",
    }),
    deps,
  );
  assert.equal(rRefundDouble.status, 409);

  // Uji cancel & reject server endpoints mengubah status komisi ke cancelled
  const rCreate2 = await handleCreateOrder(
    jsonReq("http://localhost/api/orders", "POST", "tok-umkm-1", {
      serviceId: "svc-1",
      packageId: "pkg-svc1-basic",
      brief: {
        title: "Poster Cancel API",
        serviceType: "Desain Promosi",
        description: "Deskripsi minimal lima belas karakter untuk uji cancel API.",
        goal: "Promosi",
        references: [],
        referenceLinks: [],
        outputFormat: "PNG",
        requiredText: "Cancel",
        colorConcept: "Navy",
        deadline,
      },
    }),
    deps,
  );
  const ord2 = ((await rCreate2.json()) as { order: Order }).order;
  const rCancel = await handleCancelOrder(
    jsonReq(`http://localhost/api/orders/${ord2.id}/cancel`, "POST", "tok-umkm-1", { reason: "Batal oleh UMKM" }),
    ord2.id,
    deps,
  );
  assert.equal(rCancel.status, 200);
  assert.equal(((await rCancel.json()) as { order: Order }).order.commissionStatus, "cancelled");

  const rCreate3 = await handleCreateOrder(
    jsonReq("http://localhost/api/orders", "POST", "tok-umkm-1", {
      serviceId: "svc-1",
      packageId: "pkg-svc1-basic",
      brief: {
        title: "Poster Reject API",
        serviceType: "Desain Promosi",
        description: "Deskripsi minimal lima belas karakter untuk uji reject API.",
        goal: "Promosi",
        references: [],
        referenceLinks: [],
        outputFormat: "PNG",
        requiredText: "Reject",
        colorConcept: "Navy",
        deadline,
      },
    }),
    deps,
  );
  const ord3 = ((await rCreate3.json()) as { order: Order }).order;
  const rReject = await handleRejectOrder(
    jsonReq(`http://localhost/api/orders/${ord3.id}/reject`, "POST", "tok-stu-1", { reason: "Slot pengerjaan penuh" }),
    ord3.id,
    deps,
  );
  assert.equal(rReject.status, 200);
  assert.equal(((await rReject.json()) as { order: Order }).order.commissionStatus, "cancelled");

  // Pastikan buildOrderCommissionSnapshot dengan rules kosong fallback ke 0
  const emptySnap = buildOrderCommissionSnapshot(50_000, [], { serviceId: "svc-1", categoryId: "cat-1" });
  assert.equal(emptySnap.commissionAmount, 0);
  assert.equal(emptySnap.studentNetAmount, 50_000);
});
