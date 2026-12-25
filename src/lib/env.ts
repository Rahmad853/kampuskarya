/**
 * Deteksi mode aplikasi.
 * Variabel NEXT_PUBLIC_* harus dirujuk secara statis agar di-inline oleh Next.js.
 */
export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain && firebaseConfig.projectId && firebaseConfig.appId,
);

const requestedMode = (process.env.NEXT_PUBLIC_APP_MODE ?? "").trim().toLowerCase();

export type AppMode = "demo" | "firebase";

export const APP_MODE: AppMode =
  requestedMode === "demo" ? "demo" : requestedMode === "firebase" && isFirebaseConfigured ? "firebase" : isFirebaseConfigured ? "firebase" : "demo";

export const IS_DEMO = APP_MODE === "demo";

/** true bila mode firebase diminta tetapi konfigurasi belum lengkap (aplikasi jatuh ke DEMO). */
export const FIREBASE_REQUESTED_BUT_MISSING = requestedMode === "firebase" && !isFirebaseConfigured;
