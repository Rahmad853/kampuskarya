export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(value: number): string {
  return rupiah.format(Math.round(value || 0)).replace(/\u00a0/g, " ");
}

export function formatDate(iso?: string | null, withTime = false): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function formatRelative(iso?: string | null): string {
  if (!iso) return "-";
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return "baru saja";
  if (min < 60) return `${min} menit lalu`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr} jam lalu`;
  const day = Math.round(hr / 24);
  if (day < 30) return `${day} hari lalu`;
  return formatDate(iso);
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function addDays(iso: string, days: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

/** Tanggal (YYYY-MM-DD) untuk input type="date". */
export function toDateInput(iso: string): string {
  return iso.slice(0, 10);
}

export function daysBetween(fromISO: string, toISO: string): number {
  return Math.ceil((new Date(toISO).getTime() - new Date(fromISO).getTime()) / 86_400_000);
}

export function randomId(len = 20): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let out = "";
  const arr = new Uint32Array(len);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(arr);
  else for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 2 ** 32);
  for (let i = 0; i < len; i++) out += chars[arr[i] % chars.length];
  return out;
}

export function generateOrderCode(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `KK-${y}${m}-${randomId(5).toUpperCase()}`;
}

export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "?"
  );
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function errorMessage(err: unknown): string {
  if (err instanceof Error) return mapFirebaseError(err.message, (err as { code?: string }).code);
  if (typeof err === "string") return err;
  return "Terjadi kesalahan yang tidak diketahui.";
}

function mapFirebaseError(message: string, code?: string): string {
  const map: Record<string, string> = {
    "auth/invalid-credential": "Email atau kata sandi salah.",
    "auth/wrong-password": "Email atau kata sandi salah.",
    "auth/user-not-found": "Email atau kata sandi salah.",
    "auth/email-already-in-use": "Email sudah terdaftar.",
    "auth/weak-password": "Kata sandi terlalu lemah (minimal 8 karakter).",
    "auth/invalid-email": "Format email tidak valid.",
    "auth/too-many-requests": "Terlalu banyak percobaan. Silakan tunggu beberapa menit lalu coba lagi.",
    "auth/network-request-failed": "Koneksi jaringan bermasalah.",
    "auth/requires-recent-login": "Silakan login ulang sebelum mengubah kata sandi.",
    "auth/popup-closed-by-user": "Jendela login Google ditutup sebelum selesai. Silakan coba lagi.",
    "auth/cancelled-popup-request": "Permintaan login Google sebelumnya dibatalkan. Silakan klik kembali.",
    "auth/popup-blocked": "Popup login Google diblokir oleh browser. Izinkan popup untuk situs ini lalu coba lagi.",
    "auth/account-exists-with-different-credential":
      "Email ini sudah terdaftar dengan metode login lain. Silakan masuk menggunakan Email & Kata Sandi.",
    "auth/unauthorized-domain":
      "Domain website ini belum didaftarkan di Authorized Domains Firebase Authentication. Hubungi administrator.",
    "auth/operation-not-allowed":
      "Login dengan Google belum diaktifkan pada Firebase Authentication. Hubungi administrator.",
    "auth/user-disabled": "Akun ini telah dinonaktifkan.",
    "permission-denied": "Akses ditolak: Anda tidak memiliki izin untuk tindakan ini.",
    unavailable: "Layanan sedang tidak tersedia. Periksa koneksi Anda.",
  };
  if (code && map[code]) return map[code];
  return message;
}

const SAFE_ENTITY_ID_REGEX = /^[a-zA-Z0-9_-]{3,128}$/;

/** Validasi ID dokumen/entitas agar bebas path traversal & segmen tidak sah. */
export function isValidEntityId(id: string | null | undefined): id is string {
  return typeof id === "string" && SAFE_ENTITY_ID_REGEX.test(id);
}

/** Validasi ketat agar tautan eksternal hanya mengizinkan skema http:// atau https:// (cegah javascript: XSS). */
export function isSafeHttpUrl(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /[\s\r\n\0]/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/** Validasi ketat khusus skema https:// saja (menolak http://, javascript:, data:, vbscript:, dll). */
export function isSafeHttpsUrl(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048 || /[\s\r\n\0]/.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/** Validasi ketat agar tautan navigasi internal hanya mengizinkan path relatif aman (cegah open redirect & traversal). */
export function isSafeInternalPath(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) return false;
  if (trimmed.includes("..") || /[\r\n\0\s]/.test(trimmed)) return false;
  return true;
}

/**
 * Validasi ketat URL lampiran (brief, bukti DP, hasil pekerjaan, revisi, KTM):
 * HANYA mengizinkan https:// atau path internal aman (/api/files/... atau /demo/...).
 * Menolak http://, javascript:, data:, vbscript:, file:, blob:, dan protocol-relative //.
 */
export function isSafeAttachmentUrl(raw: string | null | undefined): boolean {
  if (!raw || typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (isSafeHttpsUrl(trimmed)) return true;
  if (isSafeInternalPath(trimmed) && (trimmed.startsWith("/api/files/") || trimmed.startsWith("/demo/"))) {
    return true;
  }
  return false;
}

export function sum(values: number[]): number {
  return values.reduce((a, b) => a + b, 0);
}

export function sortByDateDesc<T extends { createdAt: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function toCSV(rows: Array<Record<string, string | number | boolean | null | undefined>>): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
}

export function downloadText(filename: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob(["\ufeff" + content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
