"use client";

import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  type Auth,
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
import { getDownloadURL, getStorage, ref, uploadBytes, type FirebaseStorage } from "firebase/storage";
import { firebaseConfig } from "@/lib/env";
import type { Attachment } from "@/types";
import type { AuthAdapter, Backend, Repository, StorageAdapter } from "../types";

let app: FirebaseApp;
let db: Firestore;
let auth: Auth;
let storage: FirebaseStorage;

function init() {
  if (app) return;
  app = getApps()[0] ?? initializeApp(firebaseConfig);
  db = initializeFirestore(app, { ignoreUndefinedProperties: true });
  auth = getAuth(app);
  storage = getStorage(app);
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
  async changePassword(currentPassword, newPassword) {
    init();
    const user = auth.currentUser;
    if (!user?.email) throw new Error("Sesi tidak ditemukan.");
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
    await updatePassword(user, newPassword);
  },
  async sendPasswordReset(email) {
    init();
    await sendPasswordResetEmail(auth, email);
  },
};

const firebaseStorage: StorageAdapter = {
  async upload(folder, file): Promise<Attachment> {
    init();
    const idToken = await auth.currentUser?.getIdToken();
    if (!idToken) {
      throw new Error("Silakan login terlebih dahulu sebelum mengunggah file.");
    }

    // Prioritaskan Vercel Blob (/api/upload) bila tersedia (gratis tanpa perlu Blaze di Firebase)
    const form = new FormData();
    form.append("file", file);
    form.append("folder", folder);
    const res = await fetch("/api/upload", {
      method: "POST",
      headers: { Authorization: `Bearer ${idToken}` },
      body: form,
    });

    if (res.ok) {
      return (await res.json()) as Attachment;
    }

    // Fallback ke Firebase Storage jika /api/upload belum dikonfigurasi (503)
    if (res.status === 503) {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
      const r = ref(storage, `${folder}/${Date.now()}-${safe}`);
      await uploadBytes(r, file, { contentType: file.type || "application/octet-stream" });
      const url = await getDownloadURL(r);
      return { name: file.name, url, contentType: file.type, size: file.size };
    }

    const errJson = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(errJson?.error ?? "Gagal mengunggah file.");
  },
};

export const firebaseBackend: Backend = {
  mode: "firebase",
  repo: firebaseRepo,
  auth: firebaseAuth,
  storage: firebaseStorage,
};
