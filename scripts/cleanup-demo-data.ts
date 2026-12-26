/**
 * Skrip pembersihan data demo (`isDemo: true`) pada Firebase produksi.
 *
 * PENGAMANAN WAJIB:
 * - Default mode adalah `--dry-run` (TIDAK menghapus apa pun).
 * - Eksekusi nyata hanya berjalan bila diberi flag eksplisit:
 *     `--apply --allow-live --backup-file "<path-backup-terverifikasi>"`
 * - MELINDUNGI MUTLAK (TIDAK PERNAH DIHAPUS):
 *     1. Seluruh akun Admin (`role === "admin"`, baik Firestore maupun Firebase Auth)
 *     2. Seluruh koleksi `categories`
 *     3. Seluruh koleksi `commission_rules` dan `commission_rule_histories`
 *     4. Seluruh akun & data pengguna nyata (`isDemo !== true`)
 */
import fs from "node:fs";
import path from "node:path";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const PROTECTED_COLLECTIONS = new Set<string>([
  "categories",
  "commission_rules",
  "commission_rule_histories",
]);

const CLEANABLE_COLLECTIONS = [
  "student_profiles",
  "umkm_profiles",
  "services",
  "portfolios",
  "orders",
  "order_briefs",
  "order_status_history",
  "payment_simulations",
  "deliverables",
  "revisions",
  "reviews",
  "notifications",
  "admin_logs",
  "commission_entries",
  "commission_adjustments",
] as const;

function resolveServiceAccount(): { projectId: string; sa: Record<string, string> } {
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
    throw new Error("Service account JSON lokal tidak ditemukan.");
  }
  const sa = JSON.parse(fs.readFileSync(candidate, "utf8")) as Record<string, string>;
  return { projectId: sa.project_id, sa };
}

function summarizeDoc(col: string, id: string, data: Record<string, unknown>): string {
  if (col === "users") return `${id} (role=${String(data.role ?? "?")}, displayName=${String(data.displayName ?? "-")})`;
  if (col === "student_profiles") return `${id} (${String(data.fullName ?? "-")} — ${String(data.university ?? "-")})`;
  if (col === "umkm_profiles") return `${id} (${String(data.businessName ?? "-")})`;
  if (col === "services") return `${id} ("${String(data.title ?? "-")}")`;
  if (col === "portfolios") return `${id} ("${String(data.title ?? "-")}")`;
  if (col === "orders") return `${id} (code=${String(data.code ?? "-")}, status=${String(data.status ?? "-")})`;
  if (col === "order_briefs") return `${id} ("${String(data.title ?? "-")}")`;
  if (col === "payment_simulations") return `${id} (orderCode=${String(data.orderCode ?? "-")}, status=${String(data.status ?? "-")})`;
  if (col === "reviews") return `${id} (rating=${String(data.rating ?? "-")})`;
  return id;
}

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes("--apply");
  const allowLive = args.includes("--allow-live");
  const includeDemoAdmin = args.includes("--include-demo-admin");
  const bIdx = args.indexOf("--backup-file");
  const backupFile = bIdx >= 0 && args[bIdx + 1] ? path.resolve(args[bIdx + 1]) : "";
  const eIdx = args.indexOf("--expect-snapshot");
  const expectSnapshotFile = eIdx >= 0 && args[eIdx + 1] ? path.resolve(args[eIdx + 1]) : "";

  if (apply) {
    if (!allowLive) {
      throw new Error("Penolakan keamanan: mode --apply memerlukan flag eksplisit --allow-live.");
    }
    if (!backupFile || !fs.existsSync(backupFile)) {
      throw new Error("Penolakan keamanan: mode --apply wajib menyertakan --backup-file yang valid dan sudah teruji.");
    }
  }

  const { projectId, sa } = resolveServiceAccount();
  const app = getApps()[0] ?? initializeApp({ credential: cert(sa), projectId });
  const db = getFirestore(app);
  const auth = getAuth(app);

  // 1. Pindai users: hanya targetkan non-admin dengan isDemo === true (+ demo-admin-1 HANYA bila --include-demo-admin diberikan)
  const usersSnap = await db.collection("users").get();
  const demoUserTargets: Array<{ uid: string; summary: string; hasAuthAccount: boolean }> = [];
  const protectedUsers: Array<{ uid: string; role: string; reason: string }> = [];

  const activeNonDemoAdmins = usersSnap.docs.filter((d) => {
    const data = d.data();
    return data.role === "admin" && data.status === "active" && d.id !== "demo-admin-1" && data.isDemo !== true;
  });

  for (const d of usersSnap.docs.sort((a, b) => a.id.localeCompare(b.id))) {
    const data = d.data();
    const role = String(data.role ?? "");
    if (role === "admin") {
      if (includeDemoAdmin && d.id === "demo-admin-1" && data.isDemo === true) {
        if (activeNonDemoAdmins.length === 0) {
          throw new Error(
            "Penolakan keamanan: tidak ditemukan akun Admin aktif selain demo-admin-1. Penghapusan demo-admin-1 dibatalkan.",
          );
        }
        let hasAuthAccount = false;
        try {
          await auth.getUser(d.id);
          hasAuthAccount = true;
        } catch {
          hasAuthAccount = false;
        }
        demoUserTargets.push({
          uid: d.id,
          summary: summarizeDoc("users", d.id, data),
          hasAuthAccount,
        });
      } else {
        protectedUsers.push({ uid: d.id, role, reason: "ADMIN_PROTECTED" });
      }
      continue;
    }
    if (data.isDemo === true) {
      let hasAuthAccount = false;
      try {
        await auth.getUser(d.id);
        hasAuthAccount = true;
      } catch {
        hasAuthAccount = false;
      }
      demoUserTargets.push({
        uid: d.id,
        summary: summarizeDoc("users", d.id, data),
        hasAuthAccount,
      });
    } else {
      protectedUsers.push({ uid: d.id, role, reason: "NON_DEMO_REAL_USER" });
    }
  }

  // 2. Pindai koleksi demo lainnya (JANGAN sentuh categories & commission_rules)
  const collectionTargets: Record<string, Array<{ id: string; summary: string }>> = {};
  let totalDocDeletions = demoUserTargets.length;

  for (const col of CLEANABLE_COLLECTIONS) {
    if (PROTECTED_COLLECTIONS.has(col)) continue;
    const snap = await db.collection(col).where("isDemo", "==", true).get();
    const list = snap.docs
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((d) => ({ id: d.id, summary: summarizeDoc(col, d.id, d.data()) }));
    if (list.length > 0) {
      collectionTargets[col] = list;
      totalDocDeletions += list.length;
    }
  }

  // Hitung koleksi dilindungi untuk konfirmasi transparan
  const protectedSummary: Record<string, number> = {};
  for (const col of PROTECTED_COLLECTIONS) {
    const snap = await db.collection(col).get();
    protectedSummary[col] = snap.size;
  }

  if (!apply) {
    console.log(
      JSON.stringify(
        {
          mode: "DRY_RUN",
          projectId,
          deleted: false,
          totalFirestoreDocsToDelete: totalDocDeletions,
          totalAuthAccountsToDelete: demoUserTargets.filter((u) => u.hasAuthAccount).length,
          protectedCollectionsUntouched: protectedSummary,
          protectedUsersUntouched: protectedUsers,
          usersToDelete: demoUserTargets,
          collectionDocsToDelete: collectionTargets,
        },
        null,
        2,
      ),
    );
    return;
  }

  // Verifikasi daftar persis sama dengan snapshot dry-run bila --expect-snapshot diberikan
  const currentTargetKey = JSON.stringify({
    users: demoUserTargets.map((u) => u.uid),
    collections: Object.fromEntries(
      Object.entries(collectionTargets).map(([c, items]) => [c, items.map((i) => i.id)]),
    ),
  });

  if (expectSnapshotFile) {
    if (!fs.existsSync(expectSnapshotFile)) {
      throw new Error(`File snapshot dry-run tidak ditemukan: ${expectSnapshotFile}`);
    }
    const expectedKey = fs.readFileSync(expectSnapshotFile, "utf8").trim();
    if (currentTargetKey !== expectedKey) {
      throw new Error(
        `SNAPSHOT_MISMATCH: Daftar target hapus saat ini BERBEDA dari dry-run! Penghapusan dibatalkan.\nExpected: ${expectedKey}\nActual:   ${currentTargetKey}`,
      );
    }
  }

  // Eksekusi hapus (hanya bila --apply --allow-live --backup-file diberikan)
  let deletedDocs = 0;
  let deletedAuth = 0;

  for (const [col, docs] of Object.entries(collectionTargets)) {
    for (const item of docs) {
      await db.collection(col).doc(item.id).delete();
      deletedDocs++;
    }
  }

  for (const u of demoUserTargets) {
    await db.collection("users").doc(u.uid).delete();
    deletedDocs++;
    if (u.hasAuthAccount) {
      await auth.deleteUser(u.uid);
      deletedAuth++;
    }
  }

  console.log(
    JSON.stringify(
      {
        mode: "APPLIED",
        projectId,
        backupFile,
        deletedFirestoreDocs: deletedDocs,
        deletedAuthAccounts: deletedAuth,
        protectedCollectionsUntouched: protectedSummary,
        protectedUsersUntouched: protectedUsers,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error("CLEANUP_FAILED:", err instanceof Error ? err.message : err);
  process.exit(1);
});
