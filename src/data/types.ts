import type { CollectionName } from "@/lib/collections";
import type { UploadPurpose } from "@/lib/upload-policy";
import type { Attachment } from "@/types";

export type WhereOp = "==" | "!=" | "in" | "array-contains";
export type WhereClause = [field: string, op: WhereOp, value: unknown];

export interface ListOptions {
  where?: WhereClause[];
}

export type BatchOp =
  | { type: "set"; col: CollectionName; id: string; data: object }
  | { type: "update"; col: CollectionName; id: string; data: object }
  | { type: "delete"; col: CollectionName; id: string };

/** Abstraksi operasi database. Diimplementasikan oleh mode DEMO dan Firebase. */
export interface Repository {
  newId(col: CollectionName): string;
  get<T>(col: CollectionName, id: string): Promise<T | null>;
  list<T>(col: CollectionName, options?: ListOptions): Promise<T[]>;
  set(col: CollectionName, id: string, data: object): Promise<void>;
  update(col: CollectionName, id: string, data: object): Promise<void>;
  remove(col: CollectionName, id: string): Promise<void>;
  /** Operasi atomik: semua berhasil atau semua gagal. */
  batch(ops: BatchOp[]): Promise<void>;
}

export interface AuthSessionProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  emailVerified: boolean;
  providers: string[];
}

export interface AuthAdapter {
  signUp(email: string, password: string): Promise<string>;
  signIn(email: string, password: string): Promise<string>;
  signInWithGoogle(): Promise<AuthSessionProfile>;
  signOut(): Promise<void>;
  onAuthChange(cb: (uid: string | null) => void): () => void;
  currentUid(): string | null;
  getCurrentAuthProfile(): AuthSessionProfile | null;
  isEmailVerified(): boolean;
  sendEmailVerification(): Promise<void>;
  reloadUser(): Promise<AuthSessionProfile | null>;
  getIdToken(forceRefresh?: boolean): Promise<string | null>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
}

export interface UploadRequestOptions {
  purpose: UploadPurpose;
  orderId?: string;
}

export interface StorageAdapter {
  /** Mengunggah file berdasarkan purpose tervalidasi; folder ditentukan penuh di server. */
  upload(options: UploadRequestOptions, file: File): Promise<Attachment>;
}

export interface Backend {
  mode: "demo" | "firebase";
  repo: Repository;
  auth: AuthAdapter;
  storage: StorageAdapter;
}
