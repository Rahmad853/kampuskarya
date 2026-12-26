/**
 * Ekspor backup read-only SELURUH koleksi & subkoleksi Cloud Firestore
 * ke file lokal DI LUAR repository git (default: C:\Kumpulan Projek\kampuskarya-backups).
 *
 * Penggunaan:
 *   npx tsx scripts/backup-firestore.ts
 *   npx tsx scripts/backup-firestore.ts --out "C:\Kumpulan Projek\kampuskarya-backups\manual.json"
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type DocumentReference, type Firestore } from "firebase-admin/firestore";

export interface SerializedDoc {
  id: string;
  data: Record<string, unknown>;
  subcollections?: Record<string, SerializedDoc[]>;
}

export interface FirestoreBackupPayload {
  formatVersion: 1;
  projectId: string;
  exportedAt: string;
  totalCollections: number;
  totalDocuments: number;
  collections: Record<string, SerializedDoc[]>;
}

function resolveServiceAccount(): { projectId: string; saPath: string; sa: Record<string, string> } {
  const cwd = process.cwd();
  const envPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  const candidate =
    envPath && fs.existsSync(envPath)
      ? envPath
      : fs
          .readdirSync(cwd)
          .filter((f) => f.includes("firebase-adminsdk") && f.endsWith(".json"))
          .map((f) => path.join(cwd, f))[0];

  if (!candidate) {
    throw new Error(
      "Service account JSON tidak ditemukan. Atur GOOGLE_APPLICATION_CREDENTIALS atau simpan file firebase-adminsdk lokal (gitignored).",
    );
  }
  const sa = JSON.parse(fs.readFileSync(candidate, "utf8")) as Record<string, string>;
  return { projectId: sa.project_id, saPath: candidate, sa };
}

function assertOutsideRepo(targetPath: string): void {
  const repoRoot = path.resolve(process.cwd()).toLowerCase();
  const resolved = path.resolve(targetPath).toLowerCase();
  if (resolved === repoRoot || resolved.startsWith(repoRoot + path.sep)) {
    throw new Error(
      `Demi keamanan data, file backup HARUS disimpan di luar repository git (${repoRoot}). Target ditolak: ${resolved}`,
    );
  }
}

async function exportDocRecursive(docRef: DocumentReference, data: Record<string, unknown>): Promise<SerializedDoc> {
  const subcols = await docRef.listCollections();
  const entry: SerializedDoc = { id: docRef.id, data };
  if (subcols.length > 0) {
    entry.subcollections = {};
    for (const sub of subcols) {
      const snap = await sub.get();
      entry.subcollections[sub.id] = [];
      for (const d of snap.docs) {
        entry.subcollections[sub.id].push(await exportDocRecursive(d.ref, d.data()));
      }
    }
  }
  return entry;
}

export async function exportAllFirestore(db: Firestore, projectId: string): Promise<FirestoreBackupPayload> {
  const rootCols = await db.listCollections();
  const collections: Record<string, SerializedDoc[]> = {};
  let totalDocuments = 0;

  for (const col of rootCols.sort((a, b) => a.id.localeCompare(b.id))) {
    const snap = await col.get();
    const docs: SerializedDoc[] = [];
    for (const d of snap.docs.sort((a, b) => a.id.localeCompare(b.id))) {
      docs.push(await exportDocRecursive(d.ref, d.data()));
      totalDocuments++;
    }
    collections[col.id] = docs;
  }

  return {
    formatVersion: 1,
    projectId,
    exportedAt: new Date().toISOString(),
    totalCollections: Object.keys(collections).length,
    totalDocuments,
    collections,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const outIdx = args.indexOf("--out");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const defaultOut = path.resolve(process.cwd(), "..", "kampuskarya-backups", `firestore-backup-${stamp}.json`);
  const outPath = outIdx >= 0 && args[outIdx + 1] ? path.resolve(args[outIdx + 1]) : defaultOut;

  assertOutsideRepo(outPath);

  const { projectId, sa } = resolveServiceAccount();
  const app = getApps()[0] ?? initializeApp({ credential: cert(sa), projectId });
  const db = getFirestore(app);

  const payload = await exportAllFirestore(db, projectId);
  const serialized = JSON.stringify(payload, null, 2);
  const sha256 = createHash("sha256").update(serialized, "utf8").digest("hex");

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, serialized, { encoding: "utf8", mode: 0o600 });

  const perCollection = Object.fromEntries(
    Object.entries(payload.collections).map(([name, docs]) => [name, docs.length]),
  );

  console.log(
    JSON.stringify(
      {
        status: "BACKUP_EXPORTED",
        projectId,
        outputPath: outPath,
        outsideRepoVerified: true,
        bytes: Buffer.byteLength(serialized, "utf8"),
        sha256,
        totalCollections: payload.totalCollections,
        totalDocuments: payload.totalDocuments,
        perCollection,
      },
      null,
      2,
    ),
  );
}

if (require.main === module) {
  main().catch((err) => {
    console.error("BACKUP_FAILED:", err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
