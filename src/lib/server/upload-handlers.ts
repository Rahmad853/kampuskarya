import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { COLLECTIONS } from "@/lib/collections";
import { isPrivatePurpose, isValidUploadPurpose, UPLOAD_POLICY } from "@/lib/upload-policy";
import { nowISO } from "@/lib/utils";
import type { Order, OrderBrief, PrivateFileMetadata, StudentProfile } from "@/types";
import { authenticateRequest, HttpAuthError, type AuthenticatedActor } from "./auth";
import { vercelBlobStorageAdapter, type BlobStorageAdapter } from "./blob-storage";
import { buildSafeContentDisposition, validateUploadedBuffer } from "./file-validation";
import { getAdminDb, ServerConfigError } from "./firebase-admin";
import { defaultRateLimiter, getClientIp, type RateLimiter } from "./rate-limit";
import {
  authorizeDownload,
  authorizeUpload,
  buildCanonicalStoragePath,
  isValidEntityId,
} from "./storage-authz";

export interface UploadHandlerDeps {
  authenticate?: (request: Request) => Promise<AuthenticatedActor>;
  storage?: BlobStorageAdapter;
  rateLimiter?: RateLimiter;
  getOrder?: (orderId: string) => Promise<Order | null>;
  getOrderBrief?: (orderId: string) => Promise<OrderBrief | null>;
  getStudentProfile?: (uid: string) => Promise<StudentProfile | null>;
  savePrivateFileMetadata?: (meta: PrivateFileMetadata) => Promise<void>;
  getPrivateFileMetadata?: (fileId: string) => Promise<PrivateFileMetadata | null>;
  recordAdminFileAccess?: (actor: AuthenticatedActor, meta: PrivateFileMetadata) => Promise<void>;
}

const defaultDeps = {
  authenticate: authenticateRequest,
  storage: vercelBlobStorageAdapter,
  rateLimiter: defaultRateLimiter,
  async getOrder(orderId: string): Promise<Order | null> {
    const snap = await getAdminDb().collection(COLLECTIONS.orders).doc(orderId).get();
    return snap.exists ? ({ ...snap.data(), id: snap.id } as Order) : null;
  },
  async getOrderBrief(orderId: string): Promise<OrderBrief | null> {
    const snap = await getAdminDb().collection(COLLECTIONS.orderBriefs).doc(orderId).get();
    return snap.exists ? ({ ...snap.data(), id: snap.id } as OrderBrief) : null;
  },
  async getStudentProfile(uid: string): Promise<StudentProfile | null> {
    const snap = await getAdminDb().collection(COLLECTIONS.studentProfiles).doc(uid).get();
    return snap.exists ? ({ ...snap.data(), id: snap.id } as StudentProfile) : null;
  },
  async savePrivateFileMetadata(meta: PrivateFileMetadata): Promise<void> {
    await getAdminDb().collection("private_files").doc(meta.id).set(meta);
  },
  async getPrivateFileMetadata(fileId: string): Promise<PrivateFileMetadata | null> {
    const snap = await getAdminDb().collection("private_files").doc(fileId).get();
    return snap.exists ? ({ ...snap.data(), id: snap.id } as PrivateFileMetadata) : null;
  },
  async recordAdminFileAccess(actor: AuthenticatedActor, meta: PrivateFileMetadata): Promise<void> {
    const now = nowISO();
    const logId = `file-access-${randomUUID()}`;
    await getAdminDb()
      .collection(COLLECTIONS.adminLogs)
      .doc(logId)
      .set({
        id: logId,
        adminId: actor.uid,
        adminName: actor.displayName,
        action: "access_private_file",
        targetType: "private_files",
        targetId: meta.id,
        details: `Mengakses dokumen privat (${meta.purpose}) milik ${meta.ownerId}${meta.orderId ? ` pada pesanan ${meta.orderId}` : ""}.`,
        createdAt: now,
        updatedAt: now,
      });
  },
};

function handleKnownError(err: unknown): NextResponse {
  if (err instanceof HttpAuthError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  if (err instanceof ServerConfigError) {
    return NextResponse.json({ error: err.message, code: err.code }, { status: err.status });
  }
  console.error("[security-upload]", err instanceof Error ? err.message : "Unexpected server error");
  return NextResponse.json({ error: "Terjadi kesalahan server saat memproses file." }, { status: 500 });
}

function rateLimitResponse(retryAfterSeconds: number, limit: number): NextResponse {
  return NextResponse.json(
    { error: "Terlalu banyak permintaan. Silakan tunggu sebentar lalu coba lagi." },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
        "X-RateLimit-Limit": String(limit),
        "X-RateLimit-Remaining": "0",
      },
    },
  );
}

export async function handleUploadRequest(
  request: Request,
  overrides: UploadHandlerDeps = {},
): Promise<NextResponse> {
  const deps = { ...defaultDeps, ...overrides };

  try {
    // 0. Rate limiting per IP untuk mencegah burst / brute-force token
    const clientIp = getClientIp(request);
    const ipLimit = deps.rateLimiter.check(`upload:ip:${clientIp}`, 20, 60_000);
    if (!ipLimit.allowed) {
      return rateLimitResponse(ipLimit.retryAfterSeconds, ipLimit.limit);
    }

    // 1. Verifikasi Firebase ID Token, role, dan status akun aktif di server
    const actor = await deps.authenticate(request);

    // 1b. Rate limiting per UID terverifikasi
    const uidLimit = deps.rateLimiter.check(`upload:uid:${actor.uid}`, 15, 60_000);
    if (!uidLimit.allowed) {
      return rateLimitResponse(uidLimit.retryAfterSeconds, uidLimit.limit);
    }

    // 2. Parse FormData secara ketat (abaikan UID / folder / role yang dimanipulasi client)
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json({ error: "Permintaan harus menggunakan multipart/form-data." }, { status: 400 });
    }

    const file = formData.get("file");
    const rawPurpose = String(formData.get("purpose") ?? "").trim();
    const rawOrderId = formData.get("orderId") ? String(formData.get("orderId")).trim() : null;

    if (!isValidUploadPurpose(rawPurpose)) {
      return NextResponse.json({ error: "Tujuan unggahan (purpose) tidak valid atau tidak diizinkan." }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File tidak ditemukan dalam permintaan." }, { status: 400 });
    }

    const rule = UPLOAD_POLICY[rawPurpose];

    // 3. Otorisasi kepemilikan pesanan, peran, & verifikasi mahasiswa di Firestore (server-side)
    let order: Order | null = null;
    if (rule.requiresOrderId) {
      if (!isValidEntityId(rawOrderId)) {
        return NextResponse.json({ error: "ID pesanan tidak valid." }, { status: 400 });
      }
      order = await deps.getOrder(rawOrderId);
    }

    let studentProfile: StudentProfile | null = null;
    if (rule.requiresVerifiedStudent) {
      studentProfile = await deps.getStudentProfile(actor.uid);
    }

    const decision = authorizeUpload(actor, {
      purpose: rawPurpose,
      orderId: rawOrderId,
      order,
      studentProfile,
    });
    if (!decision.allowed) {
      return NextResponse.json({ error: decision.error }, { status: decision.status });
    }

    // 4. Validasi isi biner (magic bytes), ukuran, MIME, ekstensi, & sanitasi nama file
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const validated = validateUploadedBuffer({
      bytes,
      declaredMime: file.type,
      originalName: file.name,
      purpose: rawPurpose,
    });
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: validated.status });
    }

    const fileId = randomUUID();
    const canonicalPath = buildCanonicalStoragePath({
      purpose: rawPurpose,
      uid: actor.uid,
      orderId: rule.requiresOrderId ? rawOrderId : null,
      fileId,
      safeName: validated.safeName,
    });

    const buffer = Buffer.from(bytes);

    // 5A. File Publik -> Public Vercel Blob Store
    if (!isPrivatePurpose(rawPurpose)) {
      const stored = await deps.storage.uploadPublic(canonicalPath, buffer, validated.contentType);
      return NextResponse.json({
        name: validated.safeName,
        url: stored.url,
        contentType: validated.contentType,
        size: validated.size,
        visibility: "public",
      });
    }

    // 5B. File Privat -> Private Vercel Blob Store + Metadata Firestore (TANPA fallback ke publik)
    const storedPrivate = await deps.storage.uploadPrivate(canonicalPath, buffer, validated.contentType);
    const meta: PrivateFileMetadata = {
      id: fileId,
      purpose: rawPurpose,
      visibility: "private",
      storageProvider: "vercel_blob_private",
      blobPathname: storedPrivate.pathname,
      ownerId: actor.uid,
      ownerRole: actor.role,
      orderId: rule.requiresOrderId ? rawOrderId : null,
      originalName: validated.safeName,
      contentType: validated.contentType,
      size: validated.size,
      sha256: validated.sha256,
      createdAt: nowISO(),
    };
    await deps.savePrivateFileMetadata(meta);

    return NextResponse.json({
      id: fileId,
      name: validated.safeName,
      url: `/api/files/${fileId}`,
      contentType: validated.contentType,
      size: validated.size,
      visibility: "private",
    });
  } catch (err) {
    return handleKnownError(err);
  }
}

export async function handleDownloadRequest(
  request: Request,
  fileId: string,
  overrides: UploadHandlerDeps = {},
): Promise<NextResponse> {
  const deps = { ...defaultDeps, ...overrides };

  try {
    // 0. Rate limiting per IP untuk mencegah enumeration/flooding
    const clientIp = getClientIp(request);
    const ipLimit = deps.rateLimiter.check(`download:ip:${clientIp}`, 60, 60_000);
    if (!ipLimit.allowed) {
      return rateLimitResponse(ipLimit.retryAfterSeconds, ipLimit.limit);
    }

    // 1. Validasi ketat parameter ID (tolak URL eksternal / path traversal)
    if (!isValidEntityId(fileId)) {
      return NextResponse.json({ error: "ID file tidak valid." }, { status: 400 });
    }

    // 2. Autentikasi & verifikasi status akun aktif via Firebase Admin SDK
    const actor = await deps.authenticate(request);

    const uidLimit = deps.rateLimiter.check(`download:uid:${actor.uid}`, 60, 60_000);
    if (!uidLimit.allowed) {
      return rateLimitResponse(uidLimit.retryAfterSeconds, uidLimit.limit);
    }

    // 3. Ambil metadata file dari koleksi privat server-only
    const meta = await deps.getPrivateFileMetadata(fileId);
    if (!meta || meta.visibility !== "private") {
      return NextResponse.json({ error: "Dokumen tidak ditemukan." }, { status: 404 });
    }

    // 4. Muat relasi pesanan/brief dari Firestore dan periksa hak akses di server
    const reqUrl = new URL(request.url);
    const queryOrderId = reqUrl.searchParams.get("orderId");
    const forceDownload = reqUrl.searchParams.get("download") === "1";

    let order: Order | null = null;
    let brief: OrderBrief | null = null;

    if (meta.orderId) {
      order = await deps.getOrder(meta.orderId);
    } else if (meta.purpose === "order_brief_reference" && isValidEntityId(queryOrderId)) {
      [order, brief] = await Promise.all([deps.getOrder(queryOrderId), deps.getOrderBrief(queryOrderId)]);
    }

    const decision = authorizeDownload(actor, meta, { order, brief });
    if (!decision.allowed) {
      return NextResponse.json({ error: decision.error }, { status: decision.status });
    }

    // 5. Catat jejak audit bila Admin mengakses dokumen privat
    if (actor.role === "admin") {
      try {
        await deps.recordAdminFileAccess(actor, meta);
      } catch {
        // Jangan menggagalkan pemeriksaan dokumen admin bila pencatatan log sekunder terganggu
      }
    }

    // 6. Baca stream dari Private Blob Store secara terautentikasi
    const blobResult = await deps.storage.readPrivate(meta.blobPathname);
    if (!blobResult) {
      return NextResponse.json({ error: "Isi dokumen tidak ditemukan di penyimpanan privat." }, { status: 404 });
    }

    const headers = new Headers();
    headers.set("Content-Type", meta.contentType);
    headers.set("Content-Disposition", buildSafeContentDisposition(meta.originalName, meta.contentType, forceDownload));
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Cache-Control", "private, no-store, no-cache, must-revalidate");
    headers.set("Pragma", "no-cache");
    headers.set("Referrer-Policy", "no-referrer");
    headers.set("Content-Security-Policy", "default-src 'none'; sandbox");
    if (meta.size > 0) {
      headers.set("Content-Length", String(meta.size));
    }

    return new NextResponse(blobResult.stream, { status: 200, headers });
  } catch (err) {
    return handleKnownError(err);
  }
}
