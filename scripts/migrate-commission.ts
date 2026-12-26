/**
 * Skrip Migrasi Non-Destruktif — Sistem Komisi Transaksi KampusKarya
 *
 * Prinsip keamanan migrasi:
 * - Default mode adalah `--dry-run` (HANYA membaca & melaporkan rencana, tidak menulis apa pun).
 * - Tidak pernah menghapus atau menimpa data pengguna, layanan, pesanan, atau pembayaran lama.
 * - Idempotent: aman dijalankan berulang kali.
 *
 * Cara pakai:
 *   1. Uji di Firebase Emulator (development):
 *      $env:FIRESTORE_EMULATOR_HOST="127.0.0.1:8080"
 *      npx tsx scripts/migrate-commission.ts --apply
 *      npx tsx scripts/migrate-commission.ts --apply --backfill-orders
 *
 *   2. Dry-run terhadap database target (cek sebelum menerapkan):
 *      npx tsx scripts/migrate-commission.ts --dry-run
 *
 *   3. Terapkan saat deploy produksi (setelah backup & review):
 *      npx tsx scripts/migrate-commission.ts --apply
 *      (opsional tambah --backfill-orders untuk menandai eksplisit pesanan lama dengan komisi 0;
 *       tanpa --backfill-orders pun aplikasi otomatis membaca pesanan lama sebagai komisi 0.)
 */

import { COLLECTIONS } from "../src/lib/collections";
import { DEFAULT_GLOBAL_COMMISSION_RULE, GLOBAL_COMMISSION_RULE_ID } from "../src/lib/commission";
import { getAdminDb } from "../src/lib/server/firebase-admin";
import type { CommissionRule, CommissionSnapshot, CommissionStatus, Order } from "../src/types";

interface MigrationSummary {
  mode: "dry-run" | "apply";
  backfillOrders: boolean;
  globalRuleCreated: boolean;
  globalRuleAlreadyExists: boolean;
  totalOrdersScanned: number;
  legacyOrdersWithoutCommission: number;
  legacyOrdersBackfilled: number;
}

export async function runCommissionMigration(options: {
  apply: boolean;
  backfillOrders: boolean;
}): Promise<MigrationSummary> {
  const db = getAdminDb();
  const now = new Date().toISOString();

  const summary: MigrationSummary = {
    mode: options.apply ? "apply" : "dry-run",
    backfillOrders: options.backfillOrders,
    globalRuleCreated: false,
    globalRuleAlreadyExists: false,
    totalOrdersScanned: 0,
    legacyOrdersWithoutCommission: 0,
    legacyOrdersBackfilled: 0,
  };

  // 1. Inisialisasi aturan global default (nilai awal 0 & nonaktif) hanya jika belum ada
  const globalRef = db.collection(COLLECTIONS.commissionRules).doc(GLOBAL_COMMISSION_RULE_ID);
  const globalSnap = await globalRef.get();
  if (globalSnap.exists) {
    summary.globalRuleAlreadyExists = true;
  } else {
    summary.globalRuleCreated = true;
    if (options.apply) {
      const rule: CommissionRule = {
        ...DEFAULT_GLOBAL_COMMISSION_RULE,
        updatedBy: "system_migration",
        updatedByName: "Migrasi Sistem",
        createdAt: now,
        updatedAt: now,
      };
      await globalRef.set(rule);
    }
  }

  // 2. Pindai pesanan lama (tanpa mengubah harga, status, atau riwayat apa pun)
  const ordersSnap = await db.collection(COLLECTIONS.orders).get();
  summary.totalOrdersScanned = ordersSnap.size;

  const legacyDocs = ordersSnap.docs.filter((d) => {
    const data = d.data() as Partial<Order>;
    return data.commissionSnapshot === undefined || data.commissionStatus === undefined;
  });
  summary.legacyOrdersWithoutCommission = legacyDocs.length;

  if (options.backfillOrders && legacyDocs.length > 0) {
    // Firestore writeBatch limit 500 ops/batch -> chunk per 400
    const CHUNK_SIZE = 400;
    for (let i = 0; i < legacyDocs.length; i += CHUNK_SIZE) {
      const chunk = legacyDocs.slice(i, i + CHUNK_SIZE);
      const batch = db.batch();
      for (const docSnap of chunk) {
        const order = docSnap.data() as Order;
        const grossAmount = Math.round(order.totalPrice);
        const isCancelledOrRejected = order.status === "cancelled" || order.status === "rejected";
        const isCompleted = order.status === "completed";
        const status: CommissionStatus = isCompleted
          ? "earned"
          : isCancelledOrRejected
            ? "cancelled"
            : "estimated";

        const legacySnapshot: CommissionSnapshot = {
          grossAmount,
          ruleId: GLOBAL_COMMISSION_RULE_ID,
          ruleScope: "global",
          ruleTargetId: null,
          ruleTargetName: "Pesanan Lama (Komisi 0)",
          ruleEnabled: false,
          ruleType: "percentage",
          ruleValue: 0,
          minAmount: null,
          maxAmount: null,
          commissionAmount: 0,
          studentNetAmount: grossAmount,
          calculatedAt: order.createdAt ?? now,
        };

        if (options.apply) {
          batch.update(docSnap.ref, {
            commissionSnapshot: order.commissionSnapshot ?? legacySnapshot,
            commissionStatus: order.commissionStatus ?? status,
            commissionEarnedAt: order.commissionEarnedAt ?? (isCompleted ? order.completedAt ?? now : null),
            commissionRefunded: order.commissionRefunded ?? false,
            commissionAdjustmentTotal: order.commissionAdjustmentTotal ?? 0,
          });
        }
        summary.legacyOrdersBackfilled += 1;
      }
      if (options.apply) {
        await batch.commit();
      }
    }
  }

  return summary;
}

async function cli() {
  const args = new Set(process.argv.slice(2));
  const apply = args.has("--apply") && !args.has("--dry-run");
  const backfillOrders = args.has("--backfill-orders");

  if (!process.env.FIRESTORE_EMULATOR_HOST && apply && !args.has("--allow-live")) {
    console.error(
      "DIBLOKIR UNTUK KEAMANAN: Menjalankan --apply di luar Firebase Emulator memerlukan flag eksplisit --allow-live setelah backup database.",
    );
    process.exit(1);
  }

  const summary = await runCommissionMigration({ apply, backfillOrders });
  console.log("COMMISSION_MIGRATION_SUMMARY:", JSON.stringify(summary, null, 2));
}

if (require.main === module) {
  cli().catch((err) => {
    console.error("COMMISSION_MIGRATION_FAILED:", err);
    process.exit(1);
  });
}
