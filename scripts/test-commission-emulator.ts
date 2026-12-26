/**
 * Pengujian Integrasi Komisi Transaksi pada Firebase Emulator Suite
 * (100% terisolasi pada proyek `demo-kampuskarya` — nol sentuhan ke produksi).
 *
 * Menguji:
 * 1. Skrip migrasi non-destruktif (`runCommissionMigration`) — dry-run, apply, backfill pesanan lama, idempotensi.
 * 2. Real Firebase Auth + Firestore Emulator melalui server API handlers (`commission-handlers.ts`).
 * 3. Firestore Security Rules untuk `commission_rules`, `commission_rule_histories`, `commission_entries`,
 *    `commission_adjustments`, serta proteksi field komisi pada `orders` + kompatibilitas transisi klien.
 */
import assert from "node:assert/strict";
import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth";
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { COLLECTIONS } from "../src/lib/collections";
import { getAdminAuth, getAdminDb } from "../src/lib/server/firebase-admin";
import {
  handleCompleteOrder,
  handleCreateOrder,
  handleGetCommissionReport,
  handleRecordCommissionRefund,
  handleSaveCommissionRule,
  handleSimulateCommission,
} from "../src/lib/server/commission-handlers";
import { handleAcceptOrder } from "../src/lib/server/workflow-handlers";
import { runCommissionMigration } from "./migrate-commission";
import type { Order } from "../src/types";

const PROJECT_ID = "demo-kampuskarya";

async function expectDenied(promise: Promise<unknown>, label: string): Promise<void> {
  try {
    await promise;
    assert.fail(`Seharusnya DITOLAK oleh Firestore Rules: ${label}`);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? String(err);
    assert.match(code, /permission-denied|PERMISSION_DENIED/i, `${label} (err=${code})`);
  }
}

function jsonReq(url: string, method: string, token: string, body?: unknown): Request {
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return new Request(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
}

async function main() {
  const adminDb = getAdminDb();
  const adminAuth = getAdminAuth();
  const now = new Date().toISOString();

  const clientApp = initializeApp({
    apiKey: "demo-api-key",
    authDomain: `${PROJECT_ID}.firebaseapp.com`,
    projectId: PROJECT_ID,
    storageBucket: `${PROJECT_ID}.appspot.com`,
  });
  const auth = getAuth(clientApp);
  const db = getFirestore(clientApp);
  connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`, { disableWarnings: true });
  const [fsHost, fsPort] = process.env.FIRESTORE_EMULATOR_HOST!.split(":");
  connectFirestoreEmulator(db, fsHost, Number(fsPort));

  // 1. Seed akun & data dasar (termasuk 1 pesanan lama tanpa field komisi)
  const users = [
    { uid: "c-admin", email: "cadmin@emu.local", role: "admin", name: "Admin Komisi" },
    { uid: "c-umkm", email: "cumkm@emu.local", role: "umkm", name: "UMKM Komisi" },
    { uid: "c-stu-1", email: "cstu1@emu.local", role: "student", name: "Mahasiswa Satu" },
    { uid: "c-stu-2", email: "cstu2@emu.local", role: "student", name: "Mahasiswa Dua" },
  ] as const;

  for (const u of users) {
    await adminAuth.createUser({
      uid: u.uid,
      email: u.email,
      password: "Password123!",
      displayName: u.name,
      emailVerified: true,
    });
    await adminDb.collection(COLLECTIONS.users).doc(u.uid).set({
      id: u.uid, email: u.email, displayName: u.name, role: u.role, status: "active", createdAt: now, updatedAt: now,
    });
  }

  await adminDb.collection(COLLECTIONS.studentProfiles).doc("c-stu-1").set({
    id: "c-stu-1", userId: "c-stu-1", fullName: "Mahasiswa Satu", university: "Unhas", major: "TI",
    city: "Makassar", province: "Sulawesi Selatan", bio: "Bio mahasiswa satu", skills: ["Desain Grafis"],
    verificationStatus: "verified", createdAt: now, updatedAt: now,
  });
  await adminDb.collection(COLLECTIONS.studentProfiles).doc("c-stu-2").set({
    id: "c-stu-2", userId: "c-stu-2", fullName: "Mahasiswa Dua", university: "UB", major: "DKV",
    city: "Malang", province: "Jawa Timur", bio: "Bio mahasiswa dua", skills: ["Desain Grafis"],
    verificationStatus: "verified", createdAt: now, updatedAt: now,
  });
  await adminDb.collection(COLLECTIONS.umkmProfiles).doc("c-umkm").set({
    id: "c-umkm", userId: "c-umkm", businessName: "Kopi Uji", ownerName: "UMKM Komisi",
    businessType: "Kuliner", description: "Usaha kopi uji", address: "Jl Uji", city: "Makassar",
    province: "Sulawesi Selatan", phone: "08123", createdAt: now, updatedAt: now,
  });
  await adminDb.collection(COLLECTIONS.categories).doc("cat-promo").set({
    id: "cat-promo", name: "Desain Promosi", slug: "desain-promosi", description: "Poster & banner",
    isActive: true, sortOrder: 1, createdAt: now, updatedAt: now,
  });
  const pkg = { id: "p-1", tier: "basic", name: "Basic", description: "1 desain", price: 80000, durationDays: 2, revisions: 1, dpPercent: 50, features: ["1 desain"] };
  await adminDb.collection(COLLECTIONS.services).doc("svc-promo-1").set({
    id: "svc-promo-1", studentId: "c-stu-1", categoryId: "cat-promo", title: "Poster Promo Uji",
    description: "Layanan poster promosi untuk pengujian emulator.", thumbnailUrl: "/demo/svc-poster-kopi.jpg",
    galleryUrls: ["/demo/svc-poster-kopi.jpg"], packages: [pkg], tags: ["poster"], status: "active",
    createdAt: now, updatedAt: now,
  });
  // Pesanan lama tanpa field komisi
  await adminDb.collection(COLLECTIONS.orders).doc("ord-legacy-1").set({
    id: "ord-legacy-1", code: "KK-LEG-001", umkmId: "c-umkm", studentId: "c-stu-1",
    serviceId: "svc-promo-1", categoryId: "cat-promo", serviceTitle: "Poster Promo Uji",
    studentName: "Mahasiswa Satu", umkmName: "Kopi Uji", packageSnapshot: pkg,
    totalPrice: 80000, dpPercent: 50, dpAmount: 40000, revisionLimit: 1, revisionsUsed: 0,
    deadline: "2027-01-15T00:00:00.000Z", status: "completed", paymentStatus: "approved",
    deliverableCount: 1, reviewed: true, createdAt: now, updatedAt: now,
  });

  // 2. Uji migrasi non-destruktif (dry-run -> apply -> backfill -> idempotent)
  const dry = await runCommissionMigration({ apply: false, backfillOrders: true });
  assert.equal(dry.globalRuleCreated, true);
  assert.equal(dry.legacyOrdersWithoutCommission, 1);
  assert.equal((await adminDb.collection(COLLECTIONS.commissionRules).doc("global").get()).exists, false);

  const applied = await runCommissionMigration({ apply: true, backfillOrders: true });
  assert.equal(applied.globalRuleCreated, true);
  assert.equal(applied.legacyOrdersBackfilled, 1);
  const migratedGlobal = (await adminDb.collection(COLLECTIONS.commissionRules).doc("global").get()).data();
  assert.equal(migratedGlobal?.enabled, false);
  assert.equal(migratedGlobal?.value, 0);
  const migratedLegacy = (await adminDb.collection(COLLECTIONS.orders).doc("ord-legacy-1").get()).data() as Order;
  assert.equal(migratedLegacy.totalPrice, 80000);
  assert.equal(migratedLegacy.commissionSnapshot?.commissionAmount, 0);
  assert.equal(migratedLegacy.commissionStatus, "earned");

  // Jalankan ulang migrasi -> idempotent (tidak buat ulang)
  const rerun = await runCommissionMigration({ apply: true, backfillOrders: true });
  assert.equal(rerun.globalRuleAlreadyExists, true);
  assert.equal(rerun.legacyOrdersWithoutCommission, 0);
  console.log("PASS [MIGRATION] Dry-run, apply, backfill pesanan lama (komisi 0), & idempotensi");

  // 3. Ambil Firebase ID Token nyata dari Auth Emulator
  const getToken = async (email: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, "Password123!");
    return cred.user.getIdToken();
  };
  const tokAdmin = await getToken("cadmin@emu.local");
  const tokUmkm = await getToken("cumkm@emu.local");
  const tokStu1 = await getToken("cstu1@emu.local");
  const tokStu2 = await getToken("cstu2@emu.local");

  // 4. Uji API server nyata dengan Auth + Firestore Emulator
  const rNonAdmin = await handleSaveCommissionRule(
    jsonReq("http://localhost/api/commission/rules", "PUT", tokStu1, {
      scope: "global", targetId: null, enabled: true, type: "percentage", value: 10, minAmount: null, maxAmount: null,
    }),
  );
  assert.equal(rNonAdmin.status, 403);

  const rSaveGlobal = await handleSaveCommissionRule(
    jsonReq("http://localhost/api/commission/rules", "PUT", tokAdmin, {
      scope: "global", targetId: null, enabled: true, type: "percentage", value: 10, minAmount: 5000, maxAmount: 20000,
      note: "Aktifkan 10% di emulator",
    }),
  );
  assert.equal(rSaveGlobal.status, 200);

  const rSim = await handleSimulateCommission(
    jsonReq("http://localhost/api/commission/simulate", "POST", tokStu1, {
      grossAmount: 80000, categoryId: "cat-promo", serviceId: "svc-promo-1",
    }),
  );
  assert.equal(rSim.status, 200);
  const simData = (await rSim.json()) as { commissionAmount: number; studentNetAmount: number };
  assert.equal(simData.commissionAmount, 8000);
  assert.equal(simData.studentNetAmount, 72000);

  const rCreate = await handleCreateOrder(
    jsonReq("http://localhost/api/orders", "POST", tokUmkm, {
      serviceId: "svc-promo-1",
      packageId: "p-1",
      brief: {
        title: "Poster Emulator Komisi", serviceType: "Desain Promosi",
        description: "Deskripsi minimal lima belas karakter untuk pengujian emulator.",
        goal: "Promosi", references: [], referenceLinks: [], outputFormat: "PNG",
        requiredText: "Promo", colorConcept: "Navy", deadline: "2027-01-20",
      },
    }),
  );
  assert.equal(rCreate.status, 201);
  const order = ((await rCreate.json()) as { order: Order }).order;
  assert.equal(order.commissionSnapshot?.commissionAmount, 8000);
  assert.equal(order.commissionStatus, "estimated");

  // 5. Uji Firestore Rules pada pesanan yang memiliki field komisi:
  //    a) Client DITOLAK memperbarui orders langsung (harus lewat server API /api/orders/[id]/accept)
  await signInWithEmailAndPassword(auth, "cstu1@emu.local", "Password123!");
  await expectDenied(
    updateDoc(doc(db, COLLECTIONS.orders, order.id), {
      status: "waiting_dp_proof", acceptedAt: now, lastStatusNote: "Diterima", updatedAt: now,
    }),
    "Mahasiswa mengubah status orders langsung tanpa server API",
  );
  //    a2) Mahasiswa 1 menerima pesanan secara sah lewat server API
  const rAccept = await handleAcceptOrder(
    jsonReq(`http://localhost/api/orders/${order.id}/accept`, "POST", tokStu1, { note: "Diterima via API" }),
    order.id,
  );
  assert.equal(rAccept.status, 200);
  //    b) Mahasiswa 1 DITOLAK bila mencoba mengubah commissionStatus atau commissionSnapshot langsung
  await expectDenied(
    updateDoc(doc(db, COLLECTIONS.orders, order.id), {
      commissionStatus: "earned", updatedAt: now,
    }),
    "Mahasiswa mengubah commissionStatus langsung",
  );
  //    c) Mahasiswa 1 DITOLAK menulis langsung ke commission_rules & membaca commission_rule_histories
  await expectDenied(
    setDoc(doc(db, COLLECTIONS.commissionRules, "global"), { enabled: false }),
    "Mahasiswa menulis commission_rules",
  );
  await expectDenied(
    getDocs(collection(db, COLLECTIONS.commissionRuleHistories)),
    "Mahasiswa membaca commission_rule_histories",
  );

  // Pindahkan ke submitted_for_review lalu selesaikan lewat server API
  await adminDb.collection(COLLECTIONS.orders).doc(order.id).update({ status: "submitted_for_review" });
  const rComplete = await handleCompleteOrder(
    jsonReq(`http://localhost/api/orders/${order.id}/complete`, "POST", tokUmkm, { note: "Selesai di emulator" }),
    order.id,
  );
  assert.equal(rComplete.status, 200);

  // Konfirmasi ganda ditolak 409
  const rDouble = await handleCompleteOrder(
    jsonReq(`http://localhost/api/orders/${order.id}/complete`, "POST", tokAdmin, {}),
    order.id,
  );
  assert.equal(rDouble.status, 409);

  // Admin catat koreksi refund -> 201
  const rRefund = await handleRecordCommissionRefund(
    jsonReq("http://localhost/api/admin/commission/refund", "POST", tokAdmin, {
      orderId: order.id, reason: "Uji koreksi refund emulator",
    }),
    undefined,
  );
  assert.equal(rRefund.status, 201);

  // 6. Uji isolasi pendapatan mahasiswa di Firestore Rules:
  //    Mahasiswa 1 BOLEH membaca commission_entries & commission_adjustments miliknya
  await signInWithEmailAndPassword(auth, "cstu1@emu.local", "Password123!");
  const ownEntry = await getDoc(doc(db, COLLECTIONS.commissionEntries, order.id));
  assert.equal(ownEntry.exists(), true);
  const ownAdj = await getDocs(
    query(collection(db, COLLECTIONS.commissionAdjustments), where("studentId", "==", "c-stu-1")),
  );
  assert.equal(ownAdj.size, 1);

  //    Mahasiswa 2 & UMKM DITOLAK membaca commission_entries & commission_adjustments milik Mahasiswa 1
  await signInWithEmailAndPassword(auth, "cstu2@emu.local", "Password123!");
  await expectDenied(getDoc(doc(db, COLLECTIONS.commissionEntries, order.id)), "Mahasiswa 2 baca komisi Mahasiswa 1");
  await expectDenied(
    getDocs(query(collection(db, COLLECTIONS.commissionAdjustments), where("studentId", "==", "c-stu-1"))),
    "Mahasiswa 2 baca refund Mahasiswa 1",
  );

  await signInWithEmailAndPassword(auth, "cumkm@emu.local", "Password123!");
  await expectDenied(getDoc(doc(db, COLLECTIONS.commissionEntries, order.id)), "UMKM baca komisi Mahasiswa 1");

  //    Anonim DITOLAK membaca commission_rules & commission_entries
  await signOut(auth);
  await expectDenied(getDoc(doc(db, COLLECTIONS.commissionRules, "global")), "Anonim baca commission_rules");
  await expectDenied(getDoc(doc(db, COLLECTIONS.commissionEntries, order.id)), "Anonim baca commission_entries");

  // 7. Admin mengambil laporan komisi lewat server API
  const rRep = await handleGetCommissionReport(
    jsonReq("http://localhost/api/admin/commission/report?studentId=c-stu-1", "GET", tokAdmin),
  );
  assert.equal(rRep.status, 200);
  const repJson = (await rRep.json()) as {
    summary: { earnedGrossTotal: number; refundCorrectionTotal: number; earnedNetTotal: number };
  };
  assert.equal(repJson.summary.earnedGrossTotal, 8000);
  assert.equal(repJson.summary.refundCorrectionTotal, -8000);
  assert.equal(repJson.summary.earnedNetTotal, 0);

  console.log("ALL_COMMISSION_EMULATOR_CHECKS_PASSED");
  process.exit(0);
}

main().catch((err) => {
  console.error("COMMISSION_EMULATOR_TEST_FAILED:", err);
  process.exit(1);
});
