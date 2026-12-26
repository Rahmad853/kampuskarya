/**
 * Uji pemulihan (restore verification) file backup Firestore pada Firebase Emulator Suite.
 * SANGAT AMAN: wajib menggunakan FIRESTORE_EMULATOR_HOST — menolak berjalan jika mengarah ke produksi.
 *
 * Penggunaan:
 *   npx firebase-tools emulators:exec --only firestore --project demo-kampuskarya "npx tsx scripts/verify-backup-restore-emulator.ts --file \"C:\Kumpulan Projek\kampuskarya-backups\firestore-backup-....json\""
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type DocumentReference } from "firebase-admin/firestore";
import type { FirestoreBackupPayload, SerializedDoc } from "./backup-firestore";

async function restoreDocRecursive(docRef: DocumentReference, entry: SerializedDoc): Promise<number> {
  await docRef.set(entry.data);
  let count = 1;
  if (entry.subcollections) {
    for (const [subName, subDocs] of Object.entries(entry.subcollections)) {
      for (const subDoc of subDocs) {
        count += await restoreDocRecursive(docRef.collection(subName).doc(subDoc.id), subDoc);
      }
    }
  }
  return count;
}

async function verifyDocRecursive(docRef: DocumentReference, expected: SerializedDoc): Promise<number> {
  const snap = await docRef.get();
  assert.equal(snap.exists, true, `Dokumen hasil restore hilang: ${docRef.path}`);
  assert.deepStrictEqual(snap.data(), expected.data, `Isi dokumen tidak cocok setelah restore: ${docRef.path}`);
  let verified = 1;
  if (expected.subcollections) {
    for (const [subName, subDocs] of Object.entries(expected.subcollections)) {
      const subSnap = await docRef.collection(subName).get();
      assert.equal(subSnap.size, subDocs.length, `Jumlah subkoleksi tidak cocok: ${docRef.path}/${subName}`);
      for (const subDoc of subDocs) {
        verified += await verifyDocRecursive(docRef.collection(subName).doc(subDoc.id), subDoc);
      }
    }
  }
  return verified;
}

async function main() {
  assert.ok(
    process.env.FIRESTORE_EMULATOR_HOST,
    "FIRESTORE_EMULATOR_HOST wajib aktif. Uji restore HANYA boleh berjalan di Firebase Emulator.",
  );

  const args = process.argv.slice(2);
  const fIdx = args.indexOf("--file");
  const rawPath = (fIdx >= 0 && args[fIdx + 1]) ? args[fIdx + 1] : (process.env.BACKUP_FILE ?? "");
  const filePath = rawPath ? path.resolve(rawPath) : "";
  assert.ok(filePath && fs.existsSync(filePath), `File backup tidak ditemukan: ${filePath}`);

  const payload = JSON.parse(fs.readFileSync(filePath, "utf8")) as FirestoreBackupPayload;
  assert.equal(payload.formatVersion, 1, "Format versi backup tidak dikenali.");

  const app = getApps()[0] ?? initializeApp({ projectId: "demo-kampuskarya" });
  const db = getFirestore(app);

  let restoredDocs = 0;
  for (const [colName, docs] of Object.entries(payload.collections)) {
    for (const entry of docs) {
      restoredDocs += await restoreDocRecursive(db.collection(colName).doc(entry.id), entry);
    }
  }

  let verifiedDocs = 0;
  const restoredCols = await db.listCollections();
  assert.equal(
    restoredCols.length,
    Object.keys(payload.collections).filter((k) => payload.collections[k].length > 0).length,
    "Jumlah koleksi non-kosong di Emulator tidak sama dengan backup.",
  );

  for (const [colName, docs] of Object.entries(payload.collections)) {
    const snap = await db.collection(colName).get();
    assert.equal(snap.size, docs.length, `Jumlah dokumen pada koleksi ${colName} tidak cocok.`);
    for (const entry of docs) {
      verifiedDocs += await verifyDocRecursive(db.collection(colName).doc(entry.id), entry);
    }
  }

  assert.equal(restoredDocs, payload.totalDocuments, "Total dokumen terpulihkan tidak cocok.");
  assert.equal(verifiedDocs, payload.totalDocuments, "Total dokumen terverifikasi tidak cocok.");

  console.log(
    JSON.stringify(
      {
        status: "BACKUP_RESTORE_EMULATOR_VERIFIED",
        backupFile: filePath,
        sourceProjectId: payload.projectId,
        exportedAt: payload.exportedAt,
        collectionsVerified: Object.keys(payload.collections).length,
        documentsRestored: restoredDocs,
        documentsDeepVerified: verifiedDocs,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error("RESTORE_VERIFY_FAILED:", err instanceof Error ? err.message : err);
  process.exit(1);
});
