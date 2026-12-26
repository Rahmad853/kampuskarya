import { requiresEmailVerification } from "@/lib/auth-policy";
import { COLLECTIONS } from "@/lib/collections";
import type { Role, UserStatus } from "@/types";
import { getAdminAuth, getAdminDb } from "./firebase-admin";

export interface AuthenticatedActor {
  uid: string;
  email: string;
  role: Role;
  status: UserStatus;
  displayName: string;
  emailVerified?: boolean;
}

export class HttpAuthError extends Error {
  readonly status: 401 | 403;

  constructor(status: 401 | 403, message: string) {
    super(message);
    this.name = "HttpAuthError";
    this.status = status;
  }
}

const VALID_ROLES = new Set<Role>(["umkm", "student", "admin"]);

/**
 * Verifikasi Firebase ID Token di sisi server menggunakan Firebase Admin SDK,
 * lalu membaca role & status akun langsung dari Firestore (tidak pernah mempercayai UID/role dari client).
 */
export async function authenticateRequest(request: Request): Promise<AuthenticatedActor> {
  const authHeader = request.headers.get("authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) {
    throw new HttpAuthError(401, "Autentikasi diperlukan. Sertakan Firebase ID Token yang valid.");
  }

  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 8192) {
    throw new HttpAuthError(401, "Token autentikasi tidak valid.");
  }

  const checkRevoked = !Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST);
  let decodedUid: string;
  let decodedEmail = "";
  let emailVerified = false;
  try {
    const decoded = await getAdminAuth().verifyIdToken(idToken, checkRevoked);
    decodedUid = decoded.uid;
    decodedEmail = decoded.email ?? "";
    emailVerified = Boolean(decoded.email_verified);
  } catch {
    throw new HttpAuthError(401, "Sesi login tidak valid atau telah kedaluwarsa. Silakan login ulang.");
  }

  const userSnap = await getAdminDb().collection(COLLECTIONS.users).doc(decodedUid).get();
  if (!userSnap.exists) {
    throw new HttpAuthError(403, "Profil akun pengguna tidak ditemukan di database.");
  }

  const userData = userSnap.data() as Record<string, unknown>;
  const role = userData.role as Role;
  const status = userData.status as UserStatus;
  const displayName = String(userData.displayName ?? decodedEmail ?? "Pengguna");

  if (!VALID_ROLES.has(role)) {
    throw new HttpAuthError(403, "Peran akun tidak valid.");
  }

  if (status !== "active") {
    throw new HttpAuthError(403, "Akun Anda sedang ditangguhkan dan tidak diizinkan mengakses layanan ini.");
  }

  if (requiresEmailVerification({ role, emailVerified })) {
    throw new HttpAuthError(
      403,
      "Email akun Anda belum diverifikasi. Silakan buka tautan verifikasi di kotak masuk email Anda terlebih dahulu.",
    );
  }

  return {
    uid: decodedUid,
    email: String(userData.email ?? decodedEmail),
    role,
    status,
    displayName,
    emailVerified,
  };
}
