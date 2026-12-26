/**
 * Pengujian Integrasi Keamanan Upload & Storage Rules pada Firebase Emulator Suite
 * (Auth Emulator + Firestore Emulator + Storage Emulator — terisolasi penuh dari produksi).
 *
 * Cara menjalankan:
 *   npx firebase-tools emulators:exec --project demo-kampuskarya "npx tsx scripts/test-upload-security-emulator.ts"
 */
import assert from "node:assert/strict";
import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { connectFirestoreEmulator, doc, getDoc, getFirestore } from "firebase/firestore";
import { connectStorageEmulator, getBytes, getStorage, ref, uploadBytes } from "firebase/storage";
import { getAdminAuth, getAdminDb } from "../src/lib/server/firebase-admin";
import { handleDownloadRequest, handleUploadRequest } from "../src/lib/server/upload-handlers";
import type { BlobStorageAdapter } from "../src/lib/server/blob-storage";

const PROJECT_ID = process.env.FIREBASE_PROJECT_ID || "demo-kampuskarya";

const PNG_BYTES = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
]);
const PDF_BYTES = new TextEncoder().encode("%PDF-1.4\n%%EOF");
const SVG_BYTES = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

interface CheckResult {
  id: string;
  label: string;
  pass: boolean;
  detail: string;
}

const results: CheckResult[] = [];
async function check(id: string, label: string, fn: () => Promise<string>) {
  try {
    const detail = await fn();
    results.push({ id, label, pass: true, detail });
    console.log(`PASS [${id}] ${label} -> ${detail}`);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    results.push({ id, label, pass: false, detail });
    console.error(`FAIL [${id}] ${label} -> ${detail}`);
  }
}

async function expectStorageDenied(promise: Promise<unknown>, context: string) {
  let denied = false;
  try {
    await promise;
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? "";
    if (code.includes("unauthorized") || code.includes("unauthenticated") || String(err).toLowerCase().includes("permission")) {
      denied = true;
    } else {
      throw err;
    }
  }
  assert.equal(denied, true, `Expected storage denial for: ${context}`);
}

async function main() {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "FIRESTORE_EMULATOR_HOST harus aktif (jalankan via firebase emulators:exec).");
  assert.ok(process.env.FIREBASE_AUTH_EMULATOR_HOST, "FIREBASE_AUTH_EMULATOR_HOST harus aktif.");
  assert.ok(process.env.FIREBASE_STORAGE_EMULATOR_HOST, "FIREBASE_STORAGE_EMULATOR_HOST harus aktif.");

  const adminDb = getAdminDb();
  const adminAuth = getAdminAuth();

  // Client SDK terhubung ke Emulator lokal (bukan produksi)
  const clientApp = initializeApp({
    apiKey: "demo-api-key",
    authDomain: `${PROJECT_ID}.firebaseapp.com`,
    projectId: PROJECT_ID,
    storageBucket: `${PROJECT_ID}.appspot.com`,
  });
  const clientAuth = getAuth(clientApp);
  const clientDb = getFirestore(clientApp);
  const clientStorage = getStorage(clientApp);

  connectAuthEmulator(clientAuth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`, { disableWarnings: true });
  const [fsHost, fsPort] = process.env.FIRESTORE_EMULATOR_HOST.split(":");
  connectFirestoreEmulator(clientDb, fsHost, Number(fsPort));
  const [stHost, stPort] = process.env.FIREBASE_STORAGE_EMULATOR_HOST.split(":");
  connectStorageEmulator(clientStorage, stHost, Number(stPort));

  // Seed akun ke Firebase Auth Emulator & Firestore Emulator (termasuk 1 akun email belum terverifikasi)
  const now = new Date().toISOString();
  const seedUsers = [
    { uid: "emu-umkm-1", email: "umkm1@emu.id", role: "umkm", status: "active", name: "UMKM Satu", emailVerified: true },
    { uid: "emu-umkm-2", email: "umkm2@emu.id", role: "umkm", status: "active", name: "UMKM Dua", emailVerified: true },
    { uid: "emu-stu-1", email: "stu1@emu.id", role: "student", status: "active", name: "Mahasiswa Satu", emailVerified: true },
    { uid: "emu-stu-2", email: "stu2@emu.id", role: "student", status: "active", name: "Mahasiswa Dua", emailVerified: true },
    { uid: "emu-admin-1", email: "admin@emu.id", role: "admin", status: "active", name: "Admin Emulator", emailVerified: true },
    { uid: "emu-susp-1", email: "susp@emu.id", role: "umkm", status: "suspended", name: "UMKM Ditangguhkan", emailVerified: true },
    { uid: "emu-unver-1", email: "unver@emu.id", role: "umkm", status: "active", name: "UMKM Belum Verifikasi Email", emailVerified: false },
  ] as const;

  const tokens: Record<string, string> = {};
  for (const u of seedUsers) {
    await adminAuth.createUser({
      uid: u.uid,
      email: u.email,
      password: "Password123!",
      displayName: u.name,
      emailVerified: u.emailVerified,
    });
    await adminDb.collection("users").doc(u.uid).set({
      id: u.uid,
      email: u.email,
      displayName: u.name,
      role: u.role,
      status: u.status,
      createdAt: now,
      updatedAt: now,
    });
    const cred = await signInWithEmailAndPassword(clientAuth, u.email, "Password123!");
    tokens[u.uid] = await cred.user.getIdToken();
  }
  await signOut(clientAuth);

  await adminDb.collection("student_profiles").doc("emu-stu-1").set({
    id: "emu-stu-1",
    userId: "emu-stu-1",
    fullName: "Mahasiswa Satu",
    university: "Universitas Indonesia",
    major: "DKV",
    city: "Depok",
    province: "Jawa Barat",
    bio: "Terverifikasi",
    skills: ["Desain Grafis"],
    verificationStatus: "verified",
    createdAt: now,
    updatedAt: now,
  });

  const baseOrder = {
    code: "KK-EMU-001",
    umkmId: "emu-umkm-1",
    studentId: "emu-stu-1",
    serviceId: "svc-emu-1",
    categoryId: "cat-1",
    serviceTitle: "Desain Poster",
    studentName: "Mahasiswa Satu",
    umkmName: "UMKM Satu",
    packageSnapshot: { id: "p1", tier: "basic", name: "Dasar", description: "Desc", price: 50000, durationDays: 2, revisions: 2, dpPercent: 50, features: ["1 desain"] },
    totalPrice: 50000,
    dpPercent: 50,
    dpAmount: 25000,
    revisionLimit: 2,
    revisionsUsed: 0,
    deadline: "2027-01-10T00:00:00.000Z",
    paymentStatus: "none",
    deliverableCount: 0,
    reviewed: false,
    createdAt: now,
    updatedAt: now,
  };
  await adminDb.collection("orders").doc("emu-ord-dp").set({ ...baseOrder, id: "emu-ord-dp", status: "waiting_dp_proof" });
  await adminDb.collection("orders").doc("emu-ord-prog").set({ ...baseOrder, id: "emu-ord-prog", status: "in_progress" });

  // Isolated in-memory blob storage adapter for API handler tests (running against REAL Firebase Auth & Firestore Emulators!)
  const privateMem = new Map<string, { body: Buffer; contentType: string }>();
  const publicMem = new Map<string, { body: Buffer; contentType: string }>();
  const emuBlobAdapter: BlobStorageAdapter = {
    async uploadPublic(pathname, body, contentType) {
      publicMem.set(pathname, { body, contentType });
      return { pathname, url: `https://emu-public.blob.local/${pathname}` };
    },
    async uploadPrivate(pathname, body, contentType) {
      privateMem.set(pathname, { body, contentType });
      return { pathname };
    },
    async readPrivate(pathname) {
      const hit = privateMem.get(pathname);
      if (!hit) return null;
      const stream = new ReadableStream<Uint8Array>({
        start(c) {
          c.enqueue(new Uint8Array(hit.body));
          c.close();
        },
      });
      return { stream, contentType: hit.contentType, size: hit.body.byteLength };
    },
  };

  function makeApiUpload(uid: string | null, purpose: string, orderId?: string, bytes: Uint8Array = PNG_BYTES, name = "file.png", mime = "image/png") {
    const fd = new FormData();
    fd.set("purpose", purpose);
    if (orderId) fd.set("orderId", orderId);
    const buf = new Uint8Array(bytes.byteLength);
    buf.set(bytes);
    fd.set("file", new File([buf.buffer], name, { type: mime }));
    const headers = new Headers();
    if (uid) headers.set("Authorization", `Bearer ${tokens[uid]}`);
    return new Request("http://localhost:3001/api/upload", { method: "POST", headers, body: fd });
  }

  function makeApiDownload(fileId: string, uid: string | null) {
    const headers = new Headers();
    if (uid) headers.set("Authorization", `Bearer ${tokens[uid]}`);
    return new Request(`http://localhost:3001/api/files/${fileId}`, { method: "GET", headers });
  }

  // ==================== API ROUTE TESTS WITH REAL FIREBASE AUTH + FIRESTORE EMULATOR ====================

  let ktmFileId = "";
  let dpFileId = "";
  let deliverableFileId = "";

  await check("SEC-01", "API /api/upload menolak pengguna tanpa login (real Firebase Admin auth)", async () => {
    const res = await handleUploadRequest(makeApiUpload(null, "student_ktm"), { storage: emuBlobAdapter });
    assert.equal(res.status, 401);
    return `HTTP ${res.status}`;
  });

  await check("SEC-14-UPLOAD", "Mahasiswa mengunggah KTM ke private storage + metadata Firestore private_files", async () => {
    const res = await handleUploadRequest(makeApiUpload("emu-stu-1", "student_ktm", undefined, PDF_BYTES, "ktm.pdf", "application/pdf"), { storage: emuBlobAdapter });
    assert.equal(res.status, 200);
    const json = (await res.json()) as { id: string; url: string };
    ktmFileId = json.id;
    assert.equal(json.url, `/api/files/${ktmFileId}`);
    return `fileId=${ktmFileId}`;
  });

  await check("SEC-02", "API /api/files/[id] menolak pengguna tanpa login", async () => {
    const res = await handleDownloadRequest(makeApiDownload(ktmFileId, null), ktmFileId, { storage: emuBlobAdapter });
    assert.equal(res.status, 401);
    return `HTTP ${res.status}`;
  });

  await check("SEC-14", "API /api/files/[id] menolak pengguna lain mengakses KTM, mengizinkan pemilik & Admin", async () => {
    assert.equal((await handleDownloadRequest(makeApiDownload(ktmFileId, "emu-stu-2"), ktmFileId, { storage: emuBlobAdapter })).status, 403);
    assert.equal((await handleDownloadRequest(makeApiDownload(ktmFileId, "emu-umkm-1"), ktmFileId, { storage: emuBlobAdapter })).status, 403);
    assert.equal((await handleDownloadRequest(makeApiDownload(ktmFileId, "emu-stu-1"), ktmFileId, { storage: emuBlobAdapter })).status, 200);
    assert.equal((await handleDownloadRequest(makeApiDownload(ktmFileId, "emu-admin-1"), ktmFileId, { storage: emuBlobAdapter })).status, 200);
    return "stu2=403, umkm1=403, owner=200, admin=200";
  });

  await check("SEC-05", "API /api/upload menolak unggah bukti DP untuk pesanan orang lain", async () => {
    const r1 = await handleUploadRequest(makeApiUpload("emu-umkm-2", "order_payment_proof", "emu-ord-dp"), { storage: emuBlobAdapter });
    const r2 = await handleUploadRequest(makeApiUpload("emu-stu-1", "order_payment_proof", "emu-ord-dp"), { storage: emuBlobAdapter });
    assert.equal(r1.status, 403);
    assert.equal(r2.status, 403);
    return "umkm2=403, stu1=403";
  });

  await check("SEC-08", "API /api/upload mengizinkan UMKM pemilik mengunggah bukti DP saat waiting_dp_proof", async () => {
    const res = await handleUploadRequest(makeApiUpload("emu-umkm-1", "order_payment_proof", "emu-ord-dp"), { storage: emuBlobAdapter });
    assert.equal(res.status, 200);
    dpFileId = ((await res.json()) as { id: string }).id;
    return `HTTP 200, fileId=${dpFileId}`;
  });

  await check("SEC-03", "API /api/files/[id] menolak UMKM lain membaca dokumen pesanan UMKM 1", async () => {
    const r = await handleDownloadRequest(makeApiDownload(dpFileId, "emu-umkm-2"), dpFileId, { storage: emuBlobAdapter });
    assert.equal(r.status, 403);
    return `HTTP ${r.status}`;
  });

  await check("SEC-06", "API /api/upload menolak UMKM mengunggah hasil pekerjaan mahasiswa", async () => {
    const r = await handleUploadRequest(makeApiUpload("emu-umkm-1", "order_deliverable", "emu-ord-prog"), { storage: emuBlobAdapter });
    assert.equal(r.status, 403);
    return `HTTP ${r.status}`;
  });

  await check("SEC-07", "API /api/upload mengizinkan mahasiswa ditugaskan mengunggah deliverable saat in_progress", async () => {
    const r = await handleUploadRequest(makeApiUpload("emu-stu-1", "order_deliverable", "emu-ord-prog"), { storage: emuBlobAdapter });
    assert.equal(r.status, 200);
    deliverableFileId = ((await r.json()) as { id: string }).id;
    return `HTTP 200, fileId=${deliverableFileId}`;
  });

  await check("SEC-04", "API /api/files/[id] & /api/upload menolak mahasiswa lain mengakses pesanan mahasiswa 1", async () => {
    const rUp = await handleUploadRequest(makeApiUpload("emu-stu-2", "order_deliverable", "emu-ord-prog"), { storage: emuBlobAdapter });
    const rDl = await handleDownloadRequest(makeApiDownload(deliverableFileId, "emu-stu-2"), deliverableFileId, { storage: emuBlobAdapter });
    assert.equal(rUp.status, 403);
    assert.equal(rDl.status, 403);
    return "upload=403, download=403";
  });

  await check("SEC-09", "Admin dapat mengunduh dokumen privat & aktivitas tercatat di Firestore admin_logs", async () => {
    const r = await handleDownloadRequest(makeApiDownload(dpFileId, "emu-admin-1"), dpFileId, { storage: emuBlobAdapter });
    assert.equal(r.status, 200);
    const logs = await adminDb.collection("admin_logs").where("targetId", "==", dpFileId).get();
    assert.ok(logs.size >= 1, "Log audit admin harus tercatat di Firestore");
    return `HTTP 200, admin_logs=${logs.size}`;
  });

  await check("SEC-11", "API /api/upload menolak MIME/SVG tidak sesuai", async () => {
    const r = await handleUploadRequest(makeApiUpload("emu-stu-1", "portfolio_media", undefined, SVG_BYTES, "a.svg", "image/svg+xml"), { storage: emuBlobAdapter });
    assert.equal(r.status, 400);
    return `HTTP ${r.status}`;
  });

  await check("SEC-12", "API /api/upload menolak file melebihi batas ukuran", async () => {
    const big = new Uint8Array(2.2 * 1024 * 1024);
    big.set(PNG_BYTES, 0);
    const r = await handleUploadRequest(makeApiUpload("emu-stu-1", "student_avatar", undefined, big, "big.png", "image/png"), { storage: emuBlobAdapter });
    assert.equal(r.status, 413);
    return `HTTP ${r.status}`;
  });

  await check("SEC-13", "Akun ditangguhkan & akses langsung client ke koleksi Firestore private_files ditolak", async () => {
    const rSusp = await handleUploadRequest(makeApiUpload("emu-susp-1", "umkm_logo"), { storage: emuBlobAdapter });
    assert.equal(rSusp.status, 403);
    await signInWithEmailAndPassword(clientAuth, "admin@emu.id", "Password123!");
    let fsDenied = false;
    try {
      await getDoc(doc(clientDb, "private_files", ktmFileId));
    } catch {
      fsDenied = true;
    }
    assert.equal(fsDenied, true, "private_files harus menolak seluruh akses client (termasuk admin via client SDK)");
    await signOut(clientAuth);
    return "suspended=403, firestore private_files client read=PERMISSION_DENIED";
  });

  // ==================== FIREBASE STORAGE RULES TESTS (REAL STORAGE EMULATOR) ====================

  await check("STORAGE-RULES-ANON", "Storage Rules menolak anonim mengunggah atau membaca dokumen privat", async () => {
    await signOut(clientAuth);
    await expectStorageDenied(uploadBytes(ref(clientStorage, "private/users/emu-stu-1/ktm/a.png"), PNG_BYTES, { contentType: "image/png" }), "anon upload ktm");
    await expectStorageDenied(getBytes(ref(clientStorage, "private/orders/emu-ord-dp/payment-proof/a.png")), "anon read dp");
    return "upload=DENIED, read=DENIED";
  });

  await check("STORAGE-RULES-ORDER-OWNERSHIP", "Storage Rules menegakkan kepemilikan pesanan via firestore.get()", async () => {
    // UMKM 1 boleh unggah bukti DP pada emu-ord-dp
    await signInWithEmailAndPassword(clientAuth, "umkm1@emu.id", "Password123!");
    const dpRef = ref(clientStorage, "private/orders/emu-ord-dp/payment-proof/struk.png");
    await uploadBytes(dpRef, PNG_BYTES, { contentType: "image/png" });
    // UMKM 1 TIDAK boleh unggah deliverable mahasiswa
    await expectStorageDenied(uploadBytes(ref(clientStorage, "private/orders/emu-ord-prog/deliverables/hack.png"), PNG_BYTES, { contentType: "image/png" }), "umkm upload deliverable");
    // UMKM 1 TIDAK boleh unggah SVG
    await expectStorageDenied(uploadBytes(ref(clientStorage, "public/users/emu-umkm-1/logo/xss.svg"), SVG_BYTES, { contentType: "image/svg+xml" }), "svg upload");

    // UMKM 2 TIDAK boleh membaca bukti DP milik UMKM 1
    await signInWithEmailAndPassword(clientAuth, "umkm2@emu.id", "Password123!");
    await expectStorageDenied(getBytes(dpRef), "umkm2 read umkm1 dp");
    await expectStorageDenied(uploadBytes(ref(clientStorage, "private/orders/emu-ord-dp/payment-proof/spoof.png"), PNG_BYTES, { contentType: "image/png" }), "umkm2 upload umkm1 dp");

    // Mahasiswa 1 boleh unggah deliverable pada emu-ord-prog & KTM miliknya
    await signInWithEmailAndPassword(clientAuth, "stu1@emu.id", "Password123!");
    const delRef = ref(clientStorage, "private/orders/emu-ord-prog/deliverables/v1.png");
    await uploadBytes(delRef, PNG_BYTES, { contentType: "image/png" });
    const ktmRef = ref(clientStorage, "private/users/emu-stu-1/ktm/ktm.pdf");
    await uploadBytes(ktmRef, PDF_BYTES, { contentType: "application/pdf" });
    // Mahasiswa 1 TIDAK boleh membaca bukti DP UMKM
    await expectStorageDenied(getBytes(dpRef), "stu1 read dp");

    // Mahasiswa 2 TIDAK boleh membaca deliverable Mahasiswa 1 atau KTM Mahasiswa 1
    await signInWithEmailAndPassword(clientAuth, "stu2@emu.id", "Password123!");
    await expectStorageDenied(getBytes(delRef), "stu2 read stu1 deliverable");
    await expectStorageDenied(getBytes(ktmRef), "stu2 read stu1 ktm");

    // Admin boleh membaca KTM dan bukti DP untuk verifikasi
    await signInWithEmailAndPassword(clientAuth, "admin@emu.id", "Password123!");
    const adminKtmBytes = await getBytes(ktmRef);
    const adminDpBytes = await getBytes(dpRef);
    assert.ok(adminKtmBytes.byteLength > 0 && adminDpBytes.byteLength > 0);
    await signOut(clientAuth);
    return "all Storage Rules ownership & role checks passed";
  });

  // Also test SEC-15: Unverified email+password non-admin user must be blocked from server API uploads
  await check("SEC-15-UNVERIFIED-EMAIL", "Pengguna Email+Sandi belum verifikasi email ditolak mengunggah file", async () => {
    const res = await handleUploadRequest(
      makeApiUpload("emu-unver-1", "umkm_logo"),
      { storage: emuBlobAdapter },
    );
    assert.equal(res.status, 403, `Expected 403 for unverified email user, got ${res.status}`);
    const body = (await res.json()) as { error?: string };
    assert.match(body.error ?? "", /belum diverifikasi/i);
    return `HTTP ${res.status} (${body.error})`;
  });

  // Also test SEC-10 against real private Vercel Blob behavior if PRIVATE_BLOB_READ_WRITE_TOKEN is set locally
  if (process.env.PRIVATE_BLOB_READ_WRITE_TOKEN) {
    await check("SEC-10-LIVE-PRIVATE-BLOB", "Akses langsung URL Private Vercel Blob tanpa izin ditolak", async () => {
      const { put, del } = await import("@vercel/blob");
      const uploaded = await put(`private/sec-test/sec10-${Date.now()}.png`, Buffer.from(PNG_BYTES), {
        access: "private",
        addRandomSuffix: true,
        contentType: "image/png",
        token: process.env.PRIVATE_BLOB_READ_WRITE_TOKEN,
      });
      try {
        const directRes = await fetch(uploaded.url);
        assert.ok(directRes.status === 401 || directRes.status === 403, `Expected 401/403 on unauthenticated private Blob URL, got ${directRes.status}`);
        return `Direct unauthenticated fetch -> HTTP ${directRes.status}`;
      } finally {
        await del(uploaded.url, { token: process.env.PRIVATE_BLOB_READ_WRITE_TOKEN });
      }
    });
  } else {
    console.log("INFO [SEC-10-LIVE-PRIVATE-BLOB] Skipped live network private Blob check (PRIVATE_BLOB_READ_WRITE_TOKEN not set in local env; verified fail-closed 503 in unit tests).");
  }

  const failed = results.filter((r) => !r.pass);
  console.log(`\nSUMMARY: ${results.length - failed.length}/${results.length} PASSED, ${failed.length} FAILED`);
  if (failed.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
