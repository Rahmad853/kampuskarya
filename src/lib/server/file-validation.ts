import { createHash } from "node:crypto";
import { UPLOAD_POLICY, type UploadPurpose, type VerifiedMimeType } from "@/lib/upload-policy";

const FORBIDDEN_EXTENSIONS = new Set([
  "svg",
  "svgz",
  "html",
  "htm",
  "xhtml",
  "js",
  "mjs",
  "cjs",
  "jsx",
  "ts",
  "tsx",
  "php",
  "phtml",
  "sh",
  "bash",
  "zsh",
  "bat",
  "cmd",
  "ps1",
  "exe",
  "dll",
  "msi",
  "com",
  "scr",
  "vbs",
  "jar",
  "jsp",
  "asp",
  "aspx",
  "xml",
]);

const MIME_EXTENSIONS: Record<VerifiedMimeType, readonly string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "application/pdf": ["pdf"],
  "application/zip": ["zip"],
};

const CANONICAL_EXT: Record<VerifiedMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "application/zip": "zip",
};

export function normalizeDeclaredMime(rawMime: string): string {
  const base = rawMime.split(";")[0]?.trim().toLowerCase() ?? "";
  if (base === "image/jpg") return "image/jpeg";
  if (base === "application/x-zip-compressed" || base === "multipart/x-zip") return "application/zip";
  return base;
}

/**
 * Deteksi MIME type asli dari magic bytes (header biner file),
 * bukan hanya mempercayai ekstensi atau Content-Type dari client.
 */
export function detectMimeFromMagicBytes(bytes: Uint8Array): VerifiedMimeType | null {
  if (bytes.length < 4) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WebP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  // PDF: %PDF-
  if (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return "application/pdf";
  }

  // ZIP: PK\x03\x04 | PK\x05\x06 | PK\x07\x08
  if (
    bytes[0] === 0x50 &&
    bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
      (bytes[2] === 0x05 && bytes[3] === 0x06) ||
      (bytes[2] === 0x07 && bytes[3] === 0x08))
  ) {
    return "application/zip";
  }

  return null;
}

export function extractRawExtension(filename: string): string | null {
  const base = filename.split(/[\\/]/).pop() ?? "";
  const idx = base.lastIndexOf(".");
  if (idx <= 0 || idx === base.length - 1) return null;
  return base.slice(idx + 1).toLowerCase();
}

export function hasPathTraversalAttempt(value: string): boolean {
  return (
    value.includes("\0") ||
    value.includes("..") ||
    value.includes("/") ||
    value.includes("\\")
  );
}

/**
 * Sanitasi nama file agar bebas dari path traversal, karakter kontrol,
 * dan memaksa ekstensi konsisten dengan MIME terverifikasi.
 */
export function sanitizeFilename(rawName: string, verifiedMime: VerifiedMimeType): string {
  const baseOnly = rawName.replace(/\0/g, "").split(/[\\/]/).pop() ?? "file";
  const withoutExt = baseOnly.replace(/\.[^.]+$/, "");
  const cleanedBase = withoutExt
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^[_-]+|[_-]+$/g, "")
    .slice(0, 60);
  const safeBase = cleanedBase || "dokumen";
  return `${safeBase}.${CANONICAL_EXT[verifiedMime]}`;
}

export type FileValidationResult =
  | {
      ok: true;
      contentType: VerifiedMimeType;
      safeName: string;
      size: number;
      sha256: string;
    }
  | {
      ok: false;
      status: 400 | 413;
      error: string;
    };

export function validateUploadedBuffer(params: {
  bytes: Uint8Array;
  declaredMime: string;
  originalName: string;
  purpose: UploadPurpose;
}): FileValidationResult {
  const { bytes, declaredMime, originalName, purpose } = params;
  const rule = UPLOAD_POLICY[purpose];

  if (!originalName || originalName.includes("\0") || originalName.includes("..")) {
    return { ok: false, status: 400, error: "Nama file tidak valid atau mengandung karakter terlarang." };
  }

  if (bytes.byteLength <= 0) {
    return { ok: false, status: 400, error: "File kosong tidak dapat diunggah." };
  }

  if (bytes.byteLength > rule.maxBytes) {
    const mb = (rule.maxBytes / (1024 * 1024)).toFixed(1).replace(".0", "");
    return { ok: false, status: 413, error: `Ukuran file melebihi batas maksimal ${mb} MB.` };
  }

  const normalizedDeclared = normalizeDeclaredMime(declaredMime);
  if (
    normalizedDeclared.includes("svg") ||
    normalizedDeclared.includes("html") ||
    normalizedDeclared.includes("javascript") ||
    normalizedDeclared.includes("xml")
  ) {
    return {
      ok: false,
      status: 400,
      error: "Format file aktif (seperti SVG, HTML, atau skrip) ditolak demi keamanan.",
    };
  }

  const rawExt = extractRawExtension(originalName);
  if (rawExt && FORBIDDEN_EXTENSIONS.has(rawExt)) {
    return {
      ok: false,
      status: 400,
      error: `Ekstensi file .${rawExt} tidak diizinkan demi keamanan.`,
    };
  }

  const detectedMime = detectMimeFromMagicBytes(bytes);
  if (!detectedMime) {
    return {
      ok: false,
      status: 400,
      error: "Isi file tidak valid atau format tidak dikenali. Gunakan JPG, PNG, WebP, PDF, atau ZIP yang sah.",
    };
  }

  if (!rule.allowedMimes.includes(detectedMime)) {
    return {
      ok: false,
      status: 400,
      error: `Format file (${detectedMime}) tidak diizinkan untuk jenis unggahan ini. Gunakan ${rule.helperLabel}.`,
    };
  }

  // Tolak spoofing Content-Type (mis. mengirim PDF tetapi mengklaim image/png)
  if (
    normalizedDeclared &&
    normalizedDeclared !== "application/octet-stream" &&
    normalizedDeclared !== detectedMime
  ) {
    return {
      ok: false,
      status: 400,
      error: "Tipe MIME file tidak sesuai dengan isi biner file.",
    };
  }

  // Tolak spoofing ekstensi (mis. mengirim ZIP bernama dokumen.png)
  if (rawExt && !MIME_EXTENSIONS[detectedMime].includes(rawExt)) {
    return {
      ok: false,
      status: 400,
      error: "Ekstensi nama file tidak sesuai dengan format isi file sebenarnya.",
    };
  }

  const safeName = sanitizeFilename(originalName, detectedMime);
  const sha256 = createHash("sha256").update(bytes).digest("hex");

  return {
    ok: true,
    contentType: detectedMime,
    safeName,
    size: bytes.byteLength,
    sha256,
  };
}

export function buildSafeContentDisposition(
  filename: string,
  contentType: string,
  forceDownload: boolean,
): string {
  const safeAscii = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "dokumen";
  const canInline =
    !forceDownload &&
    (contentType === "image/jpeg" ||
      contentType === "image/png" ||
      contentType === "image/webp" ||
      contentType === "application/pdf");
  const mode = canInline ? "inline" : "attachment";
  return `${mode}; filename="${safeAscii}"`;
}
