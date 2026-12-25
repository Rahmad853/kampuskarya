import { NextResponse } from "next/server";
import { put } from "@vercel/blob";

const MAX_BYTES = 4.5 * 1024 * 1024; // 4.5 MB (batas payload serverless)
const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "application/pdf",
  "application/zip",
  "application/x-zip-compressed",
]);

async function verifyFirebaseIdToken(idToken: string): Promise<string | null> {
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) return null;
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
    },
  );
  if (!res.ok) return null;
  const json = (await res.json()) as { users?: Array<{ localId?: string }> };
  return json.users?.[0]?.localId ?? null;
}

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json(
      { error: "BLOB_STORAGE_NOT_CONFIGURED" },
      { status: 503 },
    );
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) {
    return NextResponse.json({ error: "Autentikasi diperlukan untuk mengunggah file." }, { status: 401 });
  }

  const uid = await verifyFirebaseIdToken(token);
  if (!uid) {
    return NextResponse.json({ error: "Sesi login tidak valid. Silakan login ulang." }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const rawFolder = String(formData.get("folder") ?? "").trim();

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File tidak ditemukan dalam permintaan." }, { status: 400 });
  }

  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Ukuran file maksimal 4,5 MB." }, { status: 400 });
  }

  const contentType = file.type || "application/octet-stream";
  if (!ALLOWED_MIME.has(contentType)) {
    return NextResponse.json(
      { error: "Format file tidak didukung. Gunakan JPG, PNG, WebP, GIF, SVG, PDF, atau ZIP." },
      { status: 400 },
    );
  }

  const cleanFolder = rawFolder.replace(/[^a-zA-Z0-9/_-]/g, "").replace(/^\/+|\/+$/g, "");
  const isOwnUserFolder = cleanFolder.startsWith(`users/${uid}/`);
  const isOrderFolder = /^orders\/[a-zA-Z0-9_-]+\/(payment-proof|deliverables|revisions)$/.test(cleanFolder);
  if (!isOwnUserFolder && !isOrderFolder) {
    return NextResponse.json({ error: "Folder tujuan unggahan tidak diizinkan." }, { status: 403 });
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "file";
  const pathname = `${cleanFolder}/${Date.now()}-${safeName}`;

  const blob = await put(pathname, file, {
    access: "public",
    addRandomSuffix: true,
    contentType,
  });

  return NextResponse.json({
    name: file.name,
    url: blob.url,
    contentType,
    size: file.size,
  });
}
