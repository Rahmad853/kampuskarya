"use client";

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendEmailVerification as firebaseSendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  type Auth,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  initializeFirestore,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import { firebaseConfig } from "@/lib/env";
import type { Attachment } from "@/types";
import type { AuthAdapter, AuthSessionProfile, Backend, Repository, StorageAdapter } from "../types";

let app: FirebaseApp;
let db: Firestore;
let auth: Auth;

function init() {
  if (app) return;
  app = getApps()[0] ?? initializeApp(firebaseConfig);
  db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  auth = getAuth(app);
}

function clean(data: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
}

const firebaseRepo: Repository = {
  newId(col) {
    init();
    return doc(collection(db, col)).id;
  },
  async get<T>(col: string, id: string) {
    init();
    const snap = await getDoc(doc(db, col, id));
    return snap.exists() ? ({ ...snap.data(), id: snap.id } as T) : null;
  },
  async list<T>(col: string, options?: { where?: Array<[string, "==" | "!=" | "in" | "array-contains", unknown]> }) {
    init();
    const constraints = (options?.where ?? []).map(([f, op, v]) => where(f, op, v));
    const snap = await getDocs(query(collection(db, col), ...constraints));
    return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as T);
  },
  async set(col, id, data) {
    init();
    await setDoc(doc(db, col, id), clean(data));
  },
  async update(col, id, data) {
    init();
    await updateDoc(doc(db, col, id), clean(data));
  },
  async remove(col, id) {
    init();
    await deleteDoc(doc(db, col, id));
  },
  async batch(ops) {
    init();
    const b = writeBatch(db);
    for (const op of ops) {
      const r = doc(db, op.col, op.id);
      if (op.type === "set") b.set(r, clean(op.data));
      else if (op.type === "update") b.update(r, clean(op.data));
      else b.delete(r);
    }
    await b.commit();
  },
};

function toSessionProfile(u: FirebaseUser): AuthSessionProfile {
  const providers = u.providerData.map((p) => p.providerId).filter(Boolean);
  return {
    uid: u.uid,
    email: (u.email ?? "").trim().toLowerCase(),
    displayName: (u.displayName ?? "").trim(),
    photoURL: u.photoURL ?? null,
    emailVerified: Boolean(u.emailVerified),
    providers,
  };
}

const firebaseAuth: AuthAdapter = {
  async signUp(email, password) {
    init();
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    return cred.user.uid;
  },
  async signIn(email, password) {
    init();
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return cred.user.uid;
  },
  async signInWithGoogle() {
    init();
    const provider = new GoogleAuthProvider();
    provider.addScope("email");
    provider.addScope("profile");
    provider.setCustomParameters({ prompt: "select_account" });
    const cred = await signInWithPopup(auth, provider);
    return toSessionProfile(cred.user);
  },
  async signOut() {
    init();
    await signOut(auth);
  },
  onAuthChange(cb) {
    init();
    return onAuthStateChanged(auth, (u) => cb(u?.uid ?? null));
  },
  currentUid() {
    init();
    return auth.currentUser?.uid ?? null;
  },
  getCurrentAuthProfile() {
    init();
    return auth.currentUser ? toSessionProfile(auth.currentUser) : null;
  },
  isEmailVerified() {
    init();
    return Boolean(auth.currentUser?.emailVerified);
  },
  async sendEmailVerification() {
    init();
    const user = auth.currentUser;
    if (!user) throw new Error("Sesi login tidak ditemukan. Silakan masuk kembali.");
    if (user.emailVerified) return;
    const origin =
      typeof window !== "undefined" && window.location.origin
        ? window.location.origin
        : "https://kampuskarya.vercel.app";
    await firebaseSendEmailVerification(user, {
      url: `${origin}/verifikasi-email`,
    });
  },
  async reloadUser() {
    init();
    const user = auth.currentUser;
    if (!user) return null;
    await user.reload();
    // Refresh ID token agar claim email_verified terbaru langsung terbaca di API server
    await user.getIdToken(true);
    return toSessionProfile(user);
  },
  async getIdToken(forceRefresh = false) {
    init();
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken(forceRefresh);
  },
  async changePassword(currentPassword, newPassword) {
    init();
    const user = auth.currentUser;
    if (!user?.email) throw new Error("Sesi tidak ditemukan.");
    const hasPasswordProvider = user.providerData.some((p) => p.providerId === "password");
    if (!hasPasswordProvider) {
      throw new Error("Akun ini masuk menggunakan Google sehingga kata sandi dikelola melalui akun Google Anda.");
    }
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
    await updatePassword(user, newPassword);
  },
  async sendPasswordReset(email) {
    init();
    await sendPasswordResetEmail(auth, email);
  },
};

const firebaseStorage: StorageAdapter = {
  async upload(options, file): Promise<Attachment> {
    init();
    const idToken = await auth.currentUser?.getIdToken();
    if (!idToken) {
      throw new Error("Silakan login terlebih dahulu sebelum mengunggah file.");
    }

    const form = new FormData();
    form.append("file", file);
    form.append("purpose", options.purpose);
    if (options.orderId) {
      form.append("orderId", options.orderId);
    }

    const res = await fetch("/api/upload", {
      method: "POST",
      headers: { Authorization: `Bearer ${idToken}` },
      body: form,
    });

    if (res.ok) {
      return (await res.json()) as Attachment;
    }

    // PENTING: Jangan pernah fallback ke penyimpanan publik ketika private storage / server auth gagal.
    const errJson = (await res.json().catch(() => null)) as { error?: string; code?: string } | null;
    throw new Error(errJson?.error ?? "Gagal mengunggah file. Periksa format, hak akses, atau konfigurasi server.");
  },
};

export const firebaseBackend: Backend = {
  mode: "firebase",
  repo: firebaseRepo,
  auth: firebaseAuth,
  storage: firebaseStorage,
};
