"use client";

import type { CollectionName } from "@/lib/collections";
import { ALL_COLLECTIONS } from "@/lib/collections";
import { randomId } from "@/lib/utils";
import type { Attachment } from "@/types";
import type { AuthAdapter, AuthSessionProfile, Backend, BatchOp, ListOptions, Repository, StorageAdapter } from "../types";
import { buildDemoSeed, DEMO_PASSWORD } from "./seed";

/**
 * ===================== MODE DEMO =====================
 * Seluruh data disimpan di localStorage browser ini saja.
 * TIDAK aman untuk produksi — hanya untuk demonstrasi MVP tanpa Firebase.
 */

const DB_KEY = "kampuskarya_demo_db_v1";
const AUTH_KEY = "kampuskarya_demo_auth_v1";

type Table = Record<string, Record<string, unknown>>;
type DB = Record<string, Table>;

interface DemoAuthAccount {
  uid: string;
  hash: string;
  emailVerified?: boolean;
  providers?: string[];
  displayName?: string;
  photoURL?: string | null;
}

interface DemoAuthState {
  accounts: Record<string, DemoAuthAccount>;
  session: string | null;
}

/** Hash sederhana khusus DEMO (bukan kriptografi aman). */
function demoHash(password: string): string {
  let h = 0x811c9dc5;
  const s = `kampuskarya-demo::${password}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `demo$${h.toString(16)}$${s.length}`;
}

class PermissionError extends Error {
  code = "permission-denied";
}

function isBrowser() {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}

let memoryDB: DB | null = null;

function emptyDB(): DB {
  const db: DB = {};
  for (const c of ALL_COLLECTIONS) db[c] = {};
  return db;
}

function seedDB(): { db: DB; auth: DemoAuthState } {
  const seed = buildDemoSeed();
  const db = emptyDB();
  for (const [col, docs] of Object.entries(seed.collections)) {
    for (const doc of docs as Array<{ id: string }>) db[col][doc.id] = doc as unknown as Record<string, unknown>;
  }
  const accounts: DemoAuthState["accounts"] = {};
  for (const acc of seed.accounts) {
    accounts[acc.email.toLowerCase()] = {
      uid: acc.uid,
      hash: demoHash(DEMO_PASSWORD),
      emailVerified: true,
      providers: ["password"],
      displayName: acc.name,
      photoURL: null,
    };
  }
  return { db, auth: { accounts, session: null } };
}

function loadDB(): DB {
  if (memoryDB) return memoryDB;
  if (!isBrowser()) return emptyDB();
  const raw = localStorage.getItem(DB_KEY);
  if (raw) {
    try {
      memoryDB = JSON.parse(raw) as DB;
      for (const c of ALL_COLLECTIONS) memoryDB[c] ??= {};
      return memoryDB;
    } catch {
      /* data rusak -> seed ulang */
    }
  }
  const { db, auth } = seedDB();
  memoryDB = db;
  persistDB();
  localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  return memoryDB;
}

function persistDB() {
  if (!isBrowser() || !memoryDB) return;
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(memoryDB));
  } catch {
    throw new Error(
      "Penyimpanan DEMO di browser penuh. Gunakan file yang lebih kecil atau reset data demo di halaman Pengaturan.",
    );
  }
}

function loadAuth(): DemoAuthState {
  loadDB();
  if (!isBrowser()) return { accounts: {}, session: null };
  try {
    return JSON.parse(localStorage.getItem(AUTH_KEY) ?? "") as DemoAuthState;
  } catch {
    return { accounts: {}, session: null };
  }
}

function saveAuth(state: DemoAuthState) {
  if (isBrowser()) localStorage.setItem(AUTH_KEY, JSON.stringify(state));
}

const clone = <T,>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));

function stripUndefined(obj: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));
}

function matches(doc: Record<string, unknown>, options?: ListOptions): boolean {
  if (!options?.where) return true;
  return options.where.every(([field, op, value]) => {
    const v = doc[field];
    switch (op) {
      case "==":
        return v === value;
      case "!=":
        return v !== value;
      case "in":
        return Array.isArray(value) && value.includes(v);
      case "array-contains":
        return Array.isArray(v) && v.includes(value);
      default:
        return false;
    }
  });
}

const latency = () => new Promise((r) => setTimeout(r, 120));

function requireSession() {
  const auth = loadAuth();
  if (!auth.session) throw new PermissionError("Akses ditolak: silakan login terlebih dahulu.");
}

const PUBLIC_READ = new Set<string>(["categories", "services", "portfolios", "student_profiles", "reviews"]);

const demoRepo: Repository = {
  newId: () => randomId(20),
  async get<T>(col: CollectionName, id: string) {
    await latency();
    const doc = loadDB()[col]?.[id];
    return (doc ? clone(doc) : null) as T | null;
  },
  async list<T>(col: CollectionName, options?: ListOptions) {
    await latency();
    if (!PUBLIC_READ.has(col)) requireSession();
    return Object.values(loadDB()[col] ?? {})
      .filter((d) => matches(d, options))
      .map((d) => clone(d)) as T[];
  },
  async set(col, id, data) {
    await latency();
    requireSession();
    loadDB()[col][id] = stripUndefined(clone(data));
    persistDB();
  },
  async update(col, id, data) {
    await latency();
    requireSession();
    const db = loadDB();
    if (!db[col][id]) throw new Error(`Dokumen ${col}/${id} tidak ditemukan.`);
    db[col][id] = { ...db[col][id], ...stripUndefined(clone(data)) };
    persistDB();
  },
  async remove(col, id) {
    await latency();
    requireSession();
    delete loadDB()[col][id];
    persistDB();
  },
  async batch(ops: BatchOp[]) {
    await latency();
    requireSession();
    const db = loadDB();
    const snapshot = JSON.stringify(db);
    try {
      for (const op of ops) {
        if (op.type === "set") db[op.col][op.id] = stripUndefined(clone(op.data));
        else if (op.type === "update") {
          if (!db[op.col][op.id]) throw new Error(`Dokumen ${op.col}/${op.id} tidak ditemukan.`);
          db[op.col][op.id] = { ...db[op.col][op.id], ...stripUndefined(clone(op.data)) };
        } else delete db[op.col][op.id];
      }
      persistDB();
    } catch (e) {
      memoryDB = JSON.parse(snapshot) as DB;
      persistDB();
      throw e;
    }
  },
};

const listeners = new Set<(uid: string | null) => void>();
const emit = (uid: string | null) => listeners.forEach((l) => l(uid));

function getDemoSessionProfile(state: DemoAuthState): AuthSessionProfile | null {
  if (!state.session) return null;
  const hit = Object.entries(state.accounts).find(([, acc]) => acc.uid === state.session);
  if (!hit) return null;
  const [email, acc] = hit;
  return {
    uid: acc.uid,
    email,
    displayName: acc.displayName ?? "",
    photoURL: acc.photoURL ?? null,
    emailVerified: acc.emailVerified !== false,
    providers: acc.providers ?? ["password"],
  };
}

const demoAuth: AuthAdapter = {
  async signUp(email, password) {
    await latency();
    const state = loadAuth();
    const key = email.trim().toLowerCase();
    if (state.accounts[key]) throw Object.assign(new Error("Email sudah terdaftar."), { code: "auth/email-already-in-use" });
    const uid = randomId(28);
    // Pendaftar baru Email+Sandi di DEMO juga memulai dengan emailVerified = false agar alur verifikasi dapat diuji
    state.accounts[key] = {
      uid,
      hash: demoHash(password),
      emailVerified: false,
      providers: ["password"],
      displayName: "",
      photoURL: null,
    };
    state.session = uid;
    saveAuth(state);
    emit(uid);
    return uid;
  },
  async signIn(email, password) {
    await latency();
    const state = loadAuth();
    const acc = state.accounts[email.trim().toLowerCase()];
    if (!acc || acc.hash !== demoHash(password))
      throw Object.assign(new Error("Email atau kata sandi salah."), { code: "auth/invalid-credential" });
    state.session = acc.uid;
    saveAuth(state);
    emit(acc.uid);
    return acc.uid;
  },
  async signInWithGoogle() {
    await latency();
    const state = loadAuth();
    const demoGoogleEmail = "google.demo@gmail.com";
    let acc = state.accounts[demoGoogleEmail];
    if (!acc) {
      acc = {
        uid: `demo-google-${randomId(12)}`,
        hash: "",
        emailVerified: true,
        providers: ["google.com"],
        displayName: "Pengguna Google Demo",
        photoURL: null,
      };
      state.accounts[demoGoogleEmail] = acc;
    } else {
      acc = {
        ...acc,
        emailVerified: true,
        providers: Array.from(new Set([...(acc.providers ?? []), "google.com"])),
      };
      state.accounts[demoGoogleEmail] = acc;
    }
    state.session = acc.uid;
    saveAuth(state);
    emit(acc.uid);
    return {
      uid: acc.uid,
      email: demoGoogleEmail,
      displayName: acc.displayName ?? "Pengguna Google Demo",
      photoURL: acc.photoURL ?? null,
      emailVerified: true,
      providers: acc.providers ?? ["google.com"],
    };
  },
  async signOut() {
    const state = loadAuth();
    state.session = null;
    saveAuth(state);
    emit(null);
  },
  onAuthChange(cb) {
    listeners.add(cb);
    // panggil async agar konsisten dengan Firebase
    setTimeout(() => cb(loadAuth().session), 0);
    return () => listeners.delete(cb);
  },
  currentUid() {
    return loadAuth().session;
  },
  getCurrentAuthProfile() {
    return getDemoSessionProfile(loadAuth());
  },
  isEmailVerified() {
    return getDemoSessionProfile(loadAuth())?.emailVerified ?? false;
  },
  async sendEmailVerification() {
    await latency();
    const state = loadAuth();
    if (!state.session) throw new Error("Sesi tidak ditemukan.");
  },
  async reloadUser() {
    await latency();
    return getDemoSessionProfile(loadAuth());
  },
  async getIdToken() {
    return null;
  },
  async changePassword(currentPassword, newPassword) {
    const state = loadAuth();
    const entry = Object.entries(state.accounts).find(([, a]) => a.uid === state.session);
    if (!entry) throw new Error("Sesi tidak ditemukan.");
    const providers = entry[1].providers ?? ["password"];
    if (!providers.includes("password")) {
      throw new Error("Akun ini masuk menggunakan Google sehingga kata sandi dikelola melalui akun Google Anda.");
    }
    if (entry[1].hash !== demoHash(currentPassword)) throw new Error("Kata sandi saat ini salah.");
    state.accounts[entry[0]] = { ...entry[1], hash: demoHash(newPassword) };
    saveAuth(state);
  },
  async sendPasswordReset() {
    throw new Error("Reset kata sandi lewat email tidak tersedia di mode DEMO. Gunakan akun demo dengan kata sandi demo1234.");
  },
};

/** Khusus Mode DEMO lokal: mensimulasikan klik tautan verifikasi email di kotak masuk. */
export function simulateDemoEmailVerification(): AuthSessionProfile | null {
  const state = loadAuth();
  if (!state.session) return null;
  const entry = Object.entries(state.accounts).find(([, a]) => a.uid === state.session);
  if (!entry) return null;
  state.accounts[entry[0]] = { ...entry[1], emailVerified: true };
  saveAuth(state);
  emit(state.session);
  return getDemoSessionProfile(state);
}

async function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Gagal membaca file."));
    reader.readAsDataURL(file);
  });
}

/** Perkecil gambar agar muat di localStorage (khusus DEMO). */
async function compressImage(file: File, maxSize = 1100, quality = 0.78): Promise<string> {
  const dataUrl = await fileToDataURL(file);
  if (file.type === "image/svg+xml" || file.type === "image/gif") return dataUrl;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve(dataUrl);
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

const demoStorage: StorageAdapter = {
  async upload(options, file): Promise<Attachment> {
    requireSession();
    const isImage = file.type.startsWith("image/");
    if (file.type === "image/svg+xml" || /\.svg$/i.test(file.name)) {
      throw new Error("Format SVG tidak diizinkan demi keamanan. Gunakan JPG, PNG, atau WebP.");
    }
    if (!isImage && file.size > 1.5 * 1024 * 1024)
      throw new Error("Di mode DEMO, file non-gambar maksimal 1,5 MB karena disimpan di browser.");
    const url = isImage ? await compressImage(file) : await fileToDataURL(file);
    return {
      name: file.name,
      url,
      contentType: isImage ? "image/jpeg" : file.type,
      size: file.size,
      visibility: options.purpose.startsWith("order_") || options.purpose === "student_ktm" ? "private" : "public",
    };
  },
};

export function resetDemoData() {
  if (!isBrowser()) return;
  const { db, auth } = seedDB();
  memoryDB = db;
  persistDB();
  saveAuth(auth);
  emit(null);
}

export const demoBackend: Backend = {
  mode: "demo",
  repo: demoRepo,
  auth: demoAuth,
  storage: demoStorage,
};
