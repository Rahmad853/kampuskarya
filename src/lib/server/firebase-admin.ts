import fs from "node:fs";
import { cert, getApps, initializeApp, type App, type ServiceAccount } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

export class ServerConfigError extends Error {
  readonly code: string;
  readonly status = 503;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ServerConfigError";
    this.code = code;
  }
}

let cachedApp: App | null = null;

function isEmulatorEnv(): boolean {
  return Boolean(process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST);
}

function parseServiceAccountFromEnv(): ServiceAccount | null {
  // Opsi 1: JSON utuh (string JSON atau base64)
  const rawJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (rawJson) {
    try {
      const decoded = rawJson.startsWith("{") ? rawJson : Buffer.from(rawJson, "base64").toString("utf8");
      const parsed = JSON.parse(decoded) as Record<string, unknown>;
      const projectId = String(parsed.project_id ?? parsed.projectId ?? "");
      const clientEmail = String(parsed.client_email ?? parsed.clientEmail ?? "");
      const privateKey = String(parsed.private_key ?? parsed.privateKey ?? "").replace(/\\n/g, "\n");
      if (projectId && clientEmail && privateKey) {
        return { projectId, clientEmail, privateKey };
      }
    } catch {
      throw new ServerConfigError(
        "FIREBASE_ADMIN_INVALID_CONFIG",
        "Konfigurasi FIREBASE_SERVICE_ACCOUNT_JSON di server tidak valid.",
      );
    }
  }

  // Opsi 2: 3 variabel terpisah (direkomendasikan di Vercel)
  const projectId = (process.env.FIREBASE_PROJECT_ID ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "").trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL ?? "").trim();
  const rawKey = (process.env.FIREBASE_PRIVATE_KEY ?? "").trim();
  if (projectId && clientEmail && rawKey) {
    const privateKey = rawKey.replace(/^["']|["']$/g, "").replace(/\\n/g, "\n");
    return { projectId, clientEmail, privateKey };
  }

  // Opsi 3: File kredensial lokal (GOOGLE_APPLICATION_CREDENTIALS) — khusus pengembangan lokal
  const credPath = (process.env.GOOGLE_APPLICATION_CREDENTIALS ?? "").trim();
  if (credPath && fs.existsSync(credPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(credPath, "utf8")) as Record<string, unknown>;
      const saProjectId = String(parsed.project_id ?? parsed.projectId ?? projectId);
      const saEmail = String(parsed.client_email ?? parsed.clientEmail ?? "");
      const saKey = String(parsed.private_key ?? parsed.privateKey ?? "").replace(/\\n/g, "\n");
      if (saProjectId && saEmail && saKey) {
        return { projectId: saProjectId, clientEmail: saEmail, privateKey: saKey };
      }
    } catch {
      throw new ServerConfigError(
        "FIREBASE_ADMIN_INVALID_CONFIG",
        "File GOOGLE_APPLICATION_CREDENTIALS tidak dapat dibaca sebagai JSON service account.",
      );
    }
  }

  return null;
}

export function isFirebaseAdminConfigured(): boolean {
  if (isEmulatorEnv()) return true;
  try {
    return parseServiceAccountFromEnv() !== null;
  } catch {
    return false;
  }
}

export function getAdminApp(): App {
  if (cachedApp) return cachedApp;
  const existing = getApps()[0];
  if (existing) {
    cachedApp = existing;
    return cachedApp;
  }

  if (isEmulatorEnv()) {
    const projectId =
      process.env.FIREBASE_PROJECT_ID?.trim() ||
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
      "demo-kampuskarya";
    cachedApp = initializeApp({ projectId });
    return cachedApp;
  }

  const serviceAccount = parseServiceAccountFromEnv();
  if (!serviceAccount) {
    throw new ServerConfigError(
      "FIREBASE_ADMIN_NOT_CONFIGURED",
      "Kredensial Firebase Admin SDK server belum dikonfigurasi. Atur FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, dan FIREBASE_PRIVATE_KEY (atau FIREBASE_SERVICE_ACCOUNT_JSON) pada server.",
    );
  }

  cachedApp = initializeApp({
    credential: cert(serviceAccount),
    projectId: serviceAccount.projectId,
  });
  return cachedApp;
}

export function getAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function getAdminDb(): Firestore {
  return getFirestore(getAdminApp());
}
