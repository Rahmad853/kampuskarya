import test from "node:test";
import assert from "node:assert/strict";
import { handleDownloadRequest, handleUploadRequest, type UploadHandlerDeps } from "../src/lib/server/upload-handlers";
import { HttpAuthError, type AuthenticatedActor } from "../src/lib/server/auth";
import { ServerConfigError } from "../src/lib/server/firebase-admin";
import { createMemoryRateLimiter } from "../src/lib/server/rate-limit";
import type { BlobStorageAdapter } from "../src/lib/server/blob-storage";
import { detectMimeFromMagicBytes, sanitizeFilename, validateUploadedBuffer } from "../src/lib/server/file-validation";
import type { Order, OrderBrief, PrivateFileMetadata, StudentProfile } from "../src/types";

// Minimal valid binary payloads (magic bytes sah)
const PNG_BYTES = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
]);
const JPEG_BYTES = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const PDF_BYTES = new TextEncoder().encode("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF");
const ZIP_BYTES = Uint8Array.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);
const SVG_BYTES = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
const HTML_BYTES = new TextEncoder().encode("<!DOCTYPE html><script>alert(1)</script>");

const ACTORS: Record<string, AuthenticatedActor> = {
  "tok-umkm-1": { uid: "umkm-1", email: "umkm1@test.id", role: "umkm", status: "active", displayName: "UMKM 1" },
  "tok-umkm-2": { uid: "umkm-2", email: "umkm2@test.id", role: "umkm", status: "active", displayName: "UMKM 2" },
  "tok-student-1": { uid: "student-1", email: "stu1@test.id", role: "student", status: "active", displayName: "Mahasiswa 1" },
  "tok-student-2": { uid: "student-2", email: "stu2@test.id", role: "student", status: "active", displayName: "Mahasiswa 2" },
  "tok-admin-1": { uid: "admin-1", email: "admin@test.id", role: "admin", status: "active", displayName: "Admin 1" },
  "tok-suspended": { uid: "umkm-susp", email: "susp@test.id", role: "umkm", status: "suspended", displayName: "UMKM Suspended" },
};

function makeOrder(overrides: Partial<Order> = {}): Order {
  const now = "2026-12-26T00:00:00.000Z";
  return {
    id: "ord-sec-1",
    code: "KK-SEC-001",
    umkmId: "umkm-1",
    studentId: "student-1",
    serviceId: "svc-1",
    categoryId: "cat-1",
    serviceTitle: "Desain Poster",
    studentName: "Mahasiswa 1",
    umkmName: "UMKM 1",
    packageSnapshot: {
      id: "pkg-1",
      tier: "basic",
      name: "Paket Dasar",
      description: "Desc",
      price: 50000,
      durationDays: 2,
      revisions: 2,
      dpPercent: 50,
      features: ["1 desain"],
    },
    totalPrice: 50000,
    dpPercent: 50,
    dpAmount: 25000,
    revisionLimit: 2,
    revisionsUsed: 0,
    deadline: "2027-01-10T00:00:00.000Z",
    status: "waiting_dp_proof",
    paymentStatus: "none",
    deliverableCount: 0,
    reviewed: false,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function makeHarness() {
  const publicStore = new Map<string, { body: Buffer; contentType: string }>();
  const privateStore = new Map<string, { body: Buffer; contentType: string }>();
  const metadataStore = new Map<string, PrivateFileMetadata>();
  const orders = new Map<string, Order>();
  const briefs = new Map<string, OrderBrief>();
  const studentProfiles = new Map<string, StudentProfile>();
  const adminAuditLogs: Array<{ adminUid: string; fileId: string }> = [];

  orders.set("ord-waiting-dp", makeOrder({ id: "ord-waiting-dp", status: "waiting_dp_proof" }));
  orders.set("ord-in-progress", makeOrder({ id: "ord-in-progress", status: "in_progress" }));
  orders.set("ord-review", makeOrder({ id: "ord-review", status: "submitted_for_review", revisionsUsed: 0, revisionLimit: 2 }));
  orders.set("ord-completed", makeOrder({ id: "ord-completed", status: "completed" }));

  studentProfiles.set("student-1", {
    id: "student-1",
    userId: "student-1",
    fullName: "Mahasiswa 1",
    university: "Universitas Indonesia",
    major: "DKV",
    city: "Depok",
    province: "Jawa Barat",
    bio: "Desainer grafis berpengalaman.",
    skills: ["Desain Grafis"],
    verificationStatus: "verified",
    createdAt: "2026-12-26T00:00:00.000Z",
    updatedAt: "2026-12-26T00:00:00.000Z",
  });
  studentProfiles.set("student-2", {
    id: "student-2",
    userId: "student-2",
    fullName: "Mahasiswa 2",
    university: "ITB",
    major: "DKV",
    city: "Bandung",
    province: "Jawa Barat",
    bio: "Belum terverifikasi.",
    skills: ["Desain Grafis"],
    verificationStatus: "pending",
    createdAt: "2026-12-26T00:00:00.000Z",
    updatedAt: "2026-12-26T00:00:00.000Z",
  });

  const storage: BlobStorageAdapter = {
    async uploadPublic(pathname, body, contentType) {
      publicStore.set(pathname, { body, contentType });
      return { pathname, url: `https://public-test.blob.vercel-storage.com/${pathname}` };
    },
    async uploadPrivate(pathname, body, contentType) {
      privateStore.set(pathname, { body, contentType });
      return { pathname };
    },
    async readPrivate(pathname) {
      const item = privateStore.get(pathname);
      if (!item) return null;
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(new Uint8Array(item.body));
          controller.close();
        },
      });
      return { stream, contentType: item.contentType, size: item.body.byteLength };
    },
  };

  const deps: UploadHandlerDeps = {
    rateLimiter: createMemoryRateLimiter(),
    async authenticate(request) {
      const auth = request.headers.get("authorization") ?? "";
      if (!auth.startsWith("Bearer ")) {
        throw new HttpAuthError(401, "Autentikasi diperlukan.");
      }
      const token = auth.slice(7).trim();
      const actor = ACTORS[token];
      if (!actor) throw new HttpAuthError(401, "Token tidak valid.");
      if (actor.status !== "active") {
        throw new HttpAuthError(403, "Akun Anda sedang ditangguhkan.");
      }
      return actor;
    },
    storage,
    async getOrder(orderId) {
      return orders.get(orderId) ?? null;
    },
    async getOrderBrief(orderId) {
      return briefs.get(orderId) ?? null;
    },
    async getStudentProfile(uid) {
      return studentProfiles.get(uid) ?? null;
    },
    async savePrivateFileMetadata(meta) {
      metadataStore.set(meta.id, meta);
    },
    async getPrivateFileMetadata(fileId) {
      return metadataStore.get(fileId) ?? null;
    },
    async recordAdminFileAccess(actor, meta) {
      adminAuditLogs.push({ adminUid: actor.uid, fileId: meta.id });
    },
  };

  return { publicStore, privateStore, metadataStore, orders, briefs, adminAuditLogs, deps };
}

function makeUploadReq(params: {
  token?: string;
  purpose: string;
  orderId?: string;
  extraFields?: Record<string, string>;
  bytes?: Uint8Array;
  fileName?: string;
  mime?: string;
}) {
  const form = new FormData();
  form.set("purpose", params.purpose);
  if (params.orderId) form.set("orderId", params.orderId);
  if (params.extraFields) {
    for (const [k, v] of Object.entries(params.extraFields)) form.set(k, v);
  }
  const bytes = params.bytes ?? PNG_BYTES;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const file = new File([copy.buffer], params.fileName ?? "dokumen.png", {
    type: params.mime ?? "image/png",
  });
  form.set("file", file);

  const headers = new Headers();
  if (params.token) headers.set("Authorization", `Bearer ${params.token}`);

  return new Request("https://kampuskarya.vercel.app/api/upload", {
    method: "POST",
    headers,
    body: form,
  });
}

function makeDownloadReq(fileId: string, token?: string, query = "") {
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return new Request(`https://kampuskarya.vercel.app/api/files/${fileId}${query}`, {
    method: "GET",
    headers,
  });
}

test("SEC-01 & SEC-02: pengguna tanpa login ditolak saat upload dan download dokumen privat", async () => {
  const h = makeHarness();

  // SEC-01: upload tanpa token -> 401
  const uploadRes = await handleUploadRequest(makeUploadReq({ purpose: "student_ktm" }), h.deps);
  assert.equal(uploadRes.status, 401);

  // Buat dokumen privat sah milik student-1 dulu
  const okKtm = await handleUploadRequest(
    makeUploadReq({ token: "tok-student-1", purpose: "student_ktm", fileName: "ktm.png" }),
    h.deps,
  );
  assert.equal(okKtm.status, 200);
  const ktmJson = (await okKtm.json()) as { id: string; url: string; visibility: string };
  assert.equal(ktmJson.visibility, "private");
  assert.equal(ktmJson.url, `/api/files/${ktmJson.id}`);

  // SEC-02: download tanpa token -> 401
  const dlRes = await handleDownloadRequest(makeDownloadReq(ktmJson.id), ktmJson.id, h.deps);
  assert.equal(dlRes.status, 401);
});

test("SEC-03, SEC-05, SEC-08: UMKM hanya boleh upload & akses bukti DP miliknya sesuai status, UMKM lain ditolak", async () => {
  const h = makeHarness();

  // SEC-05: UMKM 2 mencoba unggah bukti pembayaran pesanan UMKM 1 -> 403
  const sec05UmkmOther = await handleUploadRequest(
    makeUploadReq({ token: "tok-umkm-2", purpose: "order_payment_proof", orderId: "ord-waiting-dp" }),
    h.deps,
  );
  assert.equal(sec05UmkmOther.status, 403);

  // SEC-05b: Mahasiswa mencoba unggah bukti pembayaran -> 403
  const sec05Student = await handleUploadRequest(
    makeUploadReq({ token: "tok-student-1", purpose: "order_payment_proof", orderId: "ord-waiting-dp" }),
    h.deps,
  );
  assert.equal(sec05Student.status, 403);

  // Status salah: UMKM 1 unggah bukti pembayaran pada pesanan yang sudah completed -> 409
  const wrongStatus = await handleUploadRequest(
    makeUploadReq({ token: "tok-umkm-1", purpose: "order_payment_proof", orderId: "ord-completed" }),
    h.deps,
  );
  assert.equal(wrongStatus.status, 409);

  // SEC-08: UMKM 1 unggah bukti DP pada pesanannya saat status waiting_dp_proof -> 200 (tersimpan privat)
  const okPay = await handleUploadRequest(
    makeUploadReq({ token: "tok-umkm-1", purpose: "order_payment_proof", orderId: "ord-waiting-dp", bytes: JPEG_BYTES, fileName: "struk-dp.jpg", mime: "image/jpeg" }),
    h.deps,
  );
  assert.equal(okPay.status, 200);
  const payJson = (await okPay.json()) as { id: string; url: string; visibility: string };
  assert.equal(payJson.visibility, "private");
  assert.ok(payJson.url.startsWith("/api/files/"));
  assert.equal(h.publicStore.size, 0, "Bukti pembayaran TIDAK boleh masuk public store");
  assert.equal(h.privateStore.size, 1, "Bukti pembayaran HARUS masuk private store");

  // UMKM 1 pemilik pesanan dapat membaca bukti DP miliknya -> 200 dengan header keamanan privat
  const umkm1Dl = await handleDownloadRequest(makeDownloadReq(payJson.id, "tok-umkm-1"), payJson.id, h.deps);
  assert.equal(umkm1Dl.status, 200);
  assert.equal(umkm1Dl.headers.get("x-content-type-options"), "nosniff");
  assert.match(umkm1Dl.headers.get("cache-control") ?? "", /private.*no-store/i);

  // SEC-03: UMKM 2 mencoba mengakses bukti DP pesanan UMKM 1 -> 403
  const umkm2Dl = await handleDownloadRequest(makeDownloadReq(payJson.id, "tok-umkm-2"), payJson.id, h.deps);
  assert.equal(umkm2Dl.status, 403);

  // Mahasiswa tidak boleh mengakses bukti pembayaran UMKM -> 403
  const studentDl = await handleDownloadRequest(makeDownloadReq(payJson.id, "tok-student-1"), payJson.id, h.deps);
  assert.equal(studentDl.status, 403);
});

test("SEC-04, SEC-06, SEC-07, SEC-09: deliverable mahasiswa, isolasi antar mahasiswa, blokir UMKM, dan audit Admin", async () => {
  const h = makeHarness();

  // SEC-06: UMKM mencoba mengunggah hasil pekerjaan mahasiswa -> 403
  const sec06 = await handleUploadRequest(
    makeUploadReq({ token: "tok-umkm-1", purpose: "order_deliverable", orderId: "ord-in-progress" }),
    h.deps,
  );
  assert.equal(sec06.status, 403);

  // SEC-04 (upload): Mahasiswa 2 mencoba mengunggah hasil pada pesanan milik Mahasiswa 1 -> 403
  const sec04Upload = await handleUploadRequest(
    makeUploadReq({ token: "tok-student-2", purpose: "order_deliverable", orderId: "ord-in-progress" }),
    h.deps,
  );
  assert.equal(sec04Upload.status, 403);

  // Status salah: Mahasiswa 1 unggah deliverable saat waiting_dp_proof -> 409
  const wrongStatus = await handleUploadRequest(
    makeUploadReq({ token: "tok-student-1", purpose: "order_deliverable", orderId: "ord-waiting-dp" }),
    h.deps,
  );
  assert.equal(wrongStatus.status, 409);

  // SEC-07: Mahasiswa 1 unggah hasil ZIP untuk pesanannya saat in_progress -> 200
  const okDel = await handleUploadRequest(
    makeUploadReq({
      token: "tok-student-1",
      purpose: "order_deliverable",
      orderId: "ord-in-progress",
      bytes: ZIP_BYTES,
      fileName: "hasil-final.zip",
      mime: "application/zip",
    }),
    h.deps,
  );
  assert.equal(okDel.status, 200);
  const delJson = (await okDel.json()) as { id: string; url: string };

  // Mahasiswa 1 & UMKM 1 peserta pesanan boleh mengunduh (ZIP harus attachment, bukan inline)
  const stu1Dl = await handleDownloadRequest(makeDownloadReq(delJson.id, "tok-student-1"), delJson.id, h.deps);
  assert.equal(stu1Dl.status, 200);
  assert.match(stu1Dl.headers.get("content-disposition") ?? "", /^attachment;/);

  const umkm1Dl = await handleDownloadRequest(makeDownloadReq(delJson.id, "tok-umkm-1"), delJson.id, h.deps);
  assert.equal(umkm1Dl.status, 200);

  // SEC-04 (download): Mahasiswa 2 tidak boleh membaca deliverable pesanan Mahasiswa 1 -> 403
  const stu2Dl = await handleDownloadRequest(makeDownloadReq(delJson.id, "tok-student-2"), delJson.id, h.deps);
  assert.equal(stu2Dl.status, 403);

  // SEC-03 (download): UMKM 2 tidak boleh membaca deliverable pesanan UMKM 1 -> 403
  const umkm2Dl = await handleDownloadRequest(makeDownloadReq(delJson.id, "tok-umkm-2"), delJson.id, h.deps);
  assert.equal(umkm2Dl.status, 403);

  // SEC-09: Admin dapat mengakses dokumen untuk verifikasi & dicatat di audit log
  const adminDl = await handleDownloadRequest(makeDownloadReq(delJson.id, "tok-admin-1"), delJson.id, h.deps);
  assert.equal(adminDl.status, 200);
  assert.equal(h.adminAuditLogs.length, 1);
  assert.equal(h.adminAuditLogs[0].adminUid, "admin-1");
  assert.equal(h.adminAuditLogs[0].fileId, delJson.id);
});

test("SEC-14: dokumen KTM mahasiswa hanya boleh diakses pemilik dan Admin, pengguna lain ditolak", async () => {
  const h = makeHarness();

  const okKtm = await handleUploadRequest(
    makeUploadReq({ token: "tok-student-1", purpose: "student_ktm", bytes: PDF_BYTES, fileName: "ktm.pdf", mime: "application/pdf" }),
    h.deps,
  );
  assert.equal(okKtm.status, 200);
  const { id } = (await okKtm.json()) as { id: string };

  // Pemilik (student-1) boleh baca
  assert.equal((await handleDownloadRequest(makeDownloadReq(id, "tok-student-1"), id, h.deps)).status, 200);
  // Admin boleh baca untuk verifikasi
  assert.equal((await handleDownloadRequest(makeDownloadReq(id, "tok-admin-1"), id, h.deps)).status, 200);
  // Mahasiswa lain (student-2) ditolak -> 403
  assert.equal((await handleDownloadRequest(makeDownloadReq(id, "tok-student-2"), id, h.deps)).status, 403);
  // UMKM ditolak -> 403
  assert.equal((await handleDownloadRequest(makeDownloadReq(id, "tok-umkm-1"), id, h.deps)).status, 403);
});

test("SEC-11 & SEC-12: validasi magic bytes, tolak SVG/HTML/spoofing MIME & ukuran berlebih", async () => {
  const h = makeHarness();

  // SEC-11a: SVG ditolak
  const svgRes = await handleUploadRequest(
    makeUploadReq({ token: "tok-student-1", purpose: "portfolio_media", bytes: SVG_BYTES, fileName: "xss.svg", mime: "image/svg+xml" }),
    h.deps,
  );
  assert.equal(svgRes.status, 400);

  // SEC-11b: HTML disamarkan sebagai PNG (spoofing ekstensi + MIME) -> ditolak oleh pemeriksaan magic bytes
  const spoofRes = await handleUploadRequest(
    makeUploadReq({ token: "tok-student-1", purpose: "portfolio_media", bytes: HTML_BYTES, fileName: "fake.png", mime: "image/png" }),
    h.deps,
  );
  assert.equal(spoofRes.status, 400);

  // SEC-11c: PDF asli disamarkan sebagai .png untuk avatar -> ditolak
  const pdfAsPng = await handleUploadRequest(
    makeUploadReq({ token: "tok-student-1", purpose: "student_avatar", bytes: PDF_BYTES, fileName: "avatar.png", mime: "image/png" }),
    h.deps,
  );
  assert.equal(pdfAsPng.status, 400);

  // File kosong ditolak
  const emptyRes = await handleUploadRequest(
    makeUploadReq({ token: "tok-student-1", purpose: "student_avatar", bytes: new Uint8Array(0), fileName: "empty.png", mime: "image/png" }),
    h.deps,
  );
  assert.equal(emptyRes.status, 400);

  // SEC-12: File melebihi batas ukuran (avatar maks 2 MB -> kirim 2.1 MB PNG) -> 413
  const bigPng = new Uint8Array(2.1 * 1024 * 1024);
  bigPng.set(PNG_BYTES, 0);
  const bigRes = await handleUploadRequest(
    makeUploadReq({ token: "tok-student-1", purpose: "student_avatar", bytes: bigPng, fileName: "besar.png", mime: "image/png" }),
    h.deps,
  );
  assert.equal(bigRes.status, 413);

  // Validasi fungsi utilitas magic bytes & sanitasi nama file
  assert.equal(detectMimeFromMagicBytes(PNG_BYTES), "image/png");
  assert.equal(detectMimeFromMagicBytes(SVG_BYTES), null);
  assert.equal(sanitizeFilename("../../etc/passwd.png", "image/png"), "passwd.png");
  const traversalCheck = validateUploadedBuffer({
    bytes: PNG_BYTES,
    declaredMime: "image/png",
    originalName: "../../evil.png",
    purpose: "student_avatar",
  });
  assert.equal(traversalCheck.ok, false);
});

test("SEC-13: manipulasi UID, role, folder, orderId traversal, akun ditangguhkan, dan fail-closed private storage", async () => {
  const h = makeHarness();

  // Manipulasi UID / folder / role melalui FormData diabaikan; server selalu memakai UID dari token
  const manipUpload = await handleUploadRequest(
    makeUploadReq({
      token: "tok-student-1",
      purpose: "student_ktm",
      extraFields: { uid: "student-2", role: "admin", folder: "users/student-2/ktm" },
    }),
    h.deps,
  );
  assert.equal(manipUpload.status, 200);
  const { id } = (await manipUpload.json()) as { id: string };
  const storedMeta = h.metadataStore.get(id)!;
  assert.equal(storedMeta.ownerId, "student-1", "Owner HARUS dari token terverifikasi, bukan UID body");
  assert.ok(storedMeta.blobPathname.startsWith("private/users/student-1/ktm/"));

  // Manipulasi orderId path traversal -> 400
  const badOrderId = await handleUploadRequest(
    makeUploadReq({ token: "tok-umkm-1", purpose: "order_payment_proof", orderId: "../ord-waiting-dp" }),
    h.deps,
  );
  assert.equal(badOrderId.status, 400);

  // Manipulasi URL eksternal di endpoint download -> 400
  const externalUrlDownload = await handleDownloadRequest(
    makeDownloadReq("https://evil.example/secret", "tok-admin-1"),
    "https://evil.example/secret",
    h.deps,
  );
  assert.equal(externalUrlDownload.status, 400);

  // Akun ditangguhkan (suspended) ditolak -> 403
  const suspendedRes = await handleUploadRequest(
    makeUploadReq({ token: "tok-suspended", purpose: "umkm_logo" }),
    h.deps,
  );
  assert.equal(suspendedRes.status, 403);

  // Mahasiswa belum terverifikasi ditolak mengunggah media layanan publik -> 403
  const unverifiedSvcMedia = await handleUploadRequest(
    makeUploadReq({ token: "tok-student-2", purpose: "service_media" }),
    h.deps,
  );
  assert.equal(unverifiedSvcMedia.status, 403);

  // Fail-closed: bila Private Blob Store belum dikonfigurasi, TIDAK boleh fallback ke Public Store -> 503
  const brokenPrivateStorage: BlobStorageAdapter = {
    ...h.deps.storage!,
    async uploadPrivate() {
      throw new ServerConfigError("PRIVATE_STORAGE_NOT_CONFIGURED", "Private storage belum dikonfigurasi.");
    },
  };
  const failClosedRes = await handleUploadRequest(
    makeUploadReq({ token: "tok-student-1", purpose: "student_ktm" }),
    { ...h.deps, storage: brokenPrivateStorage },
  );
  assert.equal(failClosedRes.status, 503);
  assert.equal(h.publicStore.size, 0, "Dilarang keras fallback ke public store!");
});

test("Lampiran brief privat: hanya UMKM pemilik, mahasiswa peserta pesanan terkait, dan Admin yang dapat membaca", async () => {
  const h = makeHarness();

  const okRef = await handleUploadRequest(
    makeUploadReq({ token: "tok-umkm-1", purpose: "order_brief_reference", fileName: "ref-produk.png" }),
    h.deps,
  );
  assert.equal(okRef.status, 200);
  const { id, url } = (await okRef.json()) as { id: string; url: string };

  // Sebelum brief dikirim, mahasiswa belum boleh mengakses lampiran draf milik UMKM
  assert.equal((await handleDownloadRequest(makeDownloadReq(id, "tok-student-1"), id, h.deps)).status, 403);
  // Pemilik UMKM boleh melihat pratinjau
  assert.equal((await handleDownloadRequest(makeDownloadReq(id, "tok-umkm-1"), id, h.deps)).status, 200);

  // Setelah brief pesanan dibuat dan mengikat file ini ke ord-in-progress (student-1)
  h.briefs.set("ord-in-progress", {
    id: "ord-in-progress",
    orderId: "ord-in-progress",
    umkmId: "umkm-1",
    studentId: "student-1",
    title: "Poster Promo",
    serviceType: "Desain Poster",
    description: "Deskripsi brief.",
    goal: "Tujuan brief.",
    references: [{ id, name: "ref-produk.png", url, visibility: "private" }],
    referenceLinks: [],
    outputFormat: "PNG",
    requiredText: "Promo",
    colorConcept: "Navy",
    deadline: "2027-01-10T00:00:00.000Z",
    packageName: "Paket Dasar",
    revisionLimit: 2,
    notes: "",
    createdAt: "2026-12-26T00:00:00.000Z",
    updatedAt: "2026-12-26T00:00:00.000Z",
  });

  // Mahasiswa peserta pesanan (student-1) kini boleh membaca dengan ?orderId=ord-in-progress
  assert.equal(
    (await handleDownloadRequest(makeDownloadReq(id, "tok-student-1", "?orderId=ord-in-progress"), id, h.deps)).status,
    200,
  );
  // Mahasiswa lain (student-2) tetap ditolak -> 403
  assert.equal(
    (await handleDownloadRequest(makeDownloadReq(id, "tok-student-2", "?orderId=ord-in-progress"), id, h.deps)).status,
    403,
  );
  // UMKM lain (umkm-2) tetap ditolak -> 403
  assert.equal(
    (await handleDownloadRequest(makeDownloadReq(id, "tok-umkm-2", "?orderId=ord-in-progress"), id, h.deps)).status,
    403,
  );
});

test("Rate limiting menolak burst request melebihi batas dengan HTTP 429 & header Retry-After", async () => {
  const h = makeHarness();
  let lastStatus = 0;
  let retryAfter: string | null = null;

  // Batas upload per IP adalah 20/menit -> kirim 21 permintaan dari IP sama
  for (let i = 0; i < 21; i++) {
    const req = makeUploadReq({ purpose: "student_ktm" });
    req.headers.set("x-forwarded-for", "203.0.113.99");
    const res = await handleUploadRequest(req, h.deps);
    lastStatus = res.status;
    retryAfter = res.headers.get("retry-after");
  }

  assert.equal(lastStatus, 429);
  assert.ok(retryAfter && Number(retryAfter) >= 1);
});
