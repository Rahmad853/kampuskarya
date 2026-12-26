import test from "node:test";
import assert from "node:assert/strict";
import { setRepoOverride } from "../src/data/runtime";
import type { BatchOp, ListOptions, Repository } from "../src/data/types";
import { ALL_COLLECTIONS, COLLECTIONS } from "../src/lib/collections";
import { buildDemoSeed } from "../src/data/demo/seed";
import {
  acceptOrder,
  completeOrder,
  createOrderWithBrief,
  getOrderDetail,
  requestRevision,
  submitPaymentProof,
  submitReview,
  uploadDeliverable,
  verifyPayment,
} from "../src/services/order.service";
import { saveService } from "../src/services/provider.service";
import { listPublicServices } from "../src/services/catalog.service";
import type { AppUser } from "../src/types";

function createMemoryRepo(): Repository {
  const db: Record<string, Record<string, Record<string, unknown>>> = {};
  for (const col of ALL_COLLECTIONS) db[col] = {};
  const seed = buildDemoSeed();
  for (const [col, docs] of Object.entries(seed.collections)) {
    for (const d of docs as Array<{ id: string }>) {
      db[col][d.id] = JSON.parse(JSON.stringify(d));
    }
  }
  let seq = 1;
  const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

  const matches = (doc: Record<string, unknown>, opt?: ListOptions) =>
    (opt?.where ?? []).every(([f, op, v]) => {
      const val = doc[f];
      if (op === "==") return val === v;
      if (op === "!=") return val !== v;
      if (op === "in") return Array.isArray(v) && v.includes(val);
      if (op === "array-contains") return Array.isArray(val) && val.includes(v);
      return false;
    });

  return {
    newId: (col) => `${col}-test-${seq++}`,
    async get<T>(col: string, id: string) {
      return (db[col]?.[id] ? clone(db[col][id]) : null) as T | null;
    },
    async list<T>(col: string, opt?: ListOptions) {
      return Object.values(db[col] ?? {})
        .filter((d) => matches(d, opt))
        .map((d) => clone(d)) as T[];
    },
    async set(col, id, data) {
      db[col][id] = clone(data) as Record<string, unknown>;
    },
    async update(col, id, data) {
      if (!db[col][id]) throw new Error(`Not found ${col}/${id}`);
      db[col][id] = { ...db[col][id], ...(clone(data) as Record<string, unknown>) };
    },
    async remove(col, id) {
      delete db[col][id];
    },
    async batch(ops: BatchOp[]) {
      for (const op of ops) {
        if (op.type === "set") db[op.col][op.id] = clone(op.data) as Record<string, unknown>;
        else if (op.type === "update") {
          if (!db[op.col][op.id]) throw new Error(`Not found ${op.col}/${op.id}`);
          db[op.col][op.id] = { ...db[op.col][op.id], ...(clone(op.data) as Record<string, unknown>) };
        } else delete db[op.col][op.id];
      }
    },
  };
}

test("alur lengkap E2E: buat layanan -> pesan + brief -> terima -> DP tolak & setujui -> deliverable -> revisi terbatas -> selesai -> ulasan -> blokir akses ilegal", async () => {
  const repo = createMemoryRepo();
  setRepoOverride(repo);

  const umkm1 = (await repo.get<AppUser>(COLLECTIONS.users, "demo-umkm-1"))!;
  const umkm2 = (await repo.get<AppUser>(COLLECTIONS.users, "demo-umkm-2"))!;
  const student1 = (await repo.get<AppUser>(COLLECTIONS.users, "demo-student-1"))!;
  const studentPending = (await repo.get<AppUser>(COLLECTIONS.users, "demo-student-3"))!;
  const admin1 = (await repo.get<AppUser>(COLLECTIONS.users, "demo-admin-1"))!;

  // 0. Mahasiswa yang belum terverifikasi (pending) TIDAK boleh menerbitkan layanan
  await assert.rejects(
    () =>
      saveService(studentPending, {
        title: "Layanan Ilegal Belum Verifikasi",
        categoryId: "cat-desain-promosi",
        description: "Seharusnya ditolak karena mahasiswa belum diverifikasi Admin.",
        thumbnailUrl: "/demo/svc-poster-kopi.jpg",
        galleryUrls: ["/demo/svc-poster-kopi.jpg"],
        tags: ["uji"],
        packages: [
          {
            id: "pkg-illegal-1",
            tier: "basic",
            name: "Paket Dasar",
            description: "1 desain poster.",
            price: 35000,
            durationDays: 2,
            revisions: 1,
            dpPercent: 50,
            features: ["1 desain"],
          },
        ],
      }),
    /harus diverifikasi/i,
  );

  // 1. Mahasiswa membuat layanan baru dengan batas revisi 1
  const svc = await saveService(student1, {
    title: "Desain Flyer Promosi UMKM Uji",
    categoryId: "cat-desain-promosi",
    description: "Layanan desain flyer promosi untuk pengujian otomatis alur kerja MVP KampusKarya.",
    thumbnailUrl: "/demo/svc-poster-kopi.jpg",
    galleryUrls: ["/demo/svc-poster-kopi.jpg"],
    tags: ["flyer", "uji"],
    packages: [
      {
        id: "pkg-uji-1",
        tier: "basic",
        name: "Paket Uji",
        description: "1 desain flyer A5 siap cetak.",
        price: 45000,
        durationDays: 2,
        revisions: 1,
        dpPercent: 50,
        features: ["1 desain A5", "Maksimal 1 revisi"],
      },
    ],
  });

  // Pastikan layanan baru tidak memiliki rating palsu
  const catalog = await listPublicServices({ search: "Flyer Promosi UMKM Uji" });
  assert.equal(catalog.length, 1);
  assert.equal(catalog[0].rating.count, 0);

  // 2. UMKM1 membuat pesanan + brief standar
  const deadline = new Date(Date.now() + 4 * 86_400_000).toISOString().slice(0, 10);
  const order = await createOrderWithBrief(umkm1, {
    serviceId: svc.id,
    packageId: "pkg-uji-1",
    brief: {
      title: "Flyer Promo Ramadhan",
      serviceType: "Desain Promosi",
      description: "Flyer promo minuman kopi botolan untuk dibagikan di area kampus.",
      goal: "Meningkatkan pesanan pre-order.",
      references: [],
      referenceLinks: [],
      outputFormat: "A5 PDF & PNG",
      requiredText: "Promo Kopi Botol 1L Rp45.000",
      colorConcept: "Putih dan navy bersih",
      deadline,
      notes: "Sertakan nomor WA.",
    },
  });
  assert.equal(order.status, "pending_acceptance");
  assert.equal(order.dpAmount, 22500);
  assert.equal(order.revisionLimit, 1);

  // Akses tidak sah: UMKM2 tidak boleh melihat detail pesanan UMKM1
  await assert.rejects(() => getOrderDetail(umkm2, order.id), /Akses ditolak/i);

  // Akses tidak sah: UMKM1 tidak boleh menerima pesanan sendiri
  await assert.rejects(() => acceptOrder(umkm1, order.id), /Akses ditolak/i);

  // 3. Mahasiswa menerima pesanan -> otomatis waiting_dp_proof
  const accepted = await acceptOrder(student1, order.id);
  assert.equal(accepted.status, "waiting_dp_proof");

  // 4. UMKM1 mengunggah bukti DP simulasi
  const pay1 = await submitPaymentProof(umkm1, order.id, {
    method: "simulasi_transfer_bank",
    senderName: "Andi Firmansyah",
    proof: { name: "bukti1.svg", url: "/demo/bukti-dp-simulasi.svg" },
  });
  assert.equal(pay1.isSimulation, true);
  assert.equal(pay1.status, "pending");

  // Akses tidak sah: Mahasiswa tidak boleh memverifikasi pembayaran
  await assert.rejects(() => verifyPayment(student1, pay1.id, "approved", "ok"), /Akses ditolak/i);

  // 5. Admin menolak bukti pertama -> pesanan kembali ke waiting_dp_proof
  await verifyPayment(admin1, pay1.id, "rejected", "Gambar bukti kurang jelas.");
  let detail = await getOrderDetail(umkm1, order.id);
  assert.equal(detail?.order.status, "waiting_dp_proof");

  // 6. UMKM1 unggah ulang -> Admin setujui -> pesanan menjadi in_progress
  const pay2 = await submitPaymentProof(umkm1, order.id, {
    method: "simulasi_ewallet",
    senderName: "Andi Firmansyah",
    proof: { name: "bukti2.svg", url: "/demo/bukti-dp-simulasi.svg" },
  });
  await verifyPayment(admin1, pay2.id, "approved", "Nominal DP simulasi sesuai.");
  detail = await getOrderDetail(student1, order.id);
  assert.equal(detail?.order.status, "in_progress");

  // 7. Mahasiswa unggah hasil v1 -> submitted_for_review
  const d1 = await uploadDeliverable(student1, order.id, {
    files: [{ name: "flyer-v1.jpg", url: "/demo/svc-poster-kopi.jpg" }],
    note: "Draf pertama flyer promo.",
  });
  assert.equal(d1.version, 1);

  // 8. UMKM1 minta revisi #1 (batas paket = 1) -> berhasil
  const rev1 = await requestRevision(umkm1, order.id, {
    note: "Mohon perbesar ukuran font harga promo agar lebih terbaca.",
  });
  assert.equal(rev1.revisionNumber, 1);

  // 9. Mahasiswa unggah hasil v2 -> revisi #1 menjadi resolved
  const d2 = await uploadDeliverable(student1, order.id, {
    files: [{ name: "flyer-v2.jpg", url: "/demo/svc-poster-kopi.jpg" }],
    note: "Ukuran font harga sudah diperbesar.",
  });
  assert.equal(d2.version, 2);

  // 10. UMKM1 mencoba minta revisi #2 -> HARUS DITOLAK karena batas revisi = 1
  await assert.rejects(
    () => requestRevision(umkm1, order.id, { note: "Minta revisi kedua walau kuota sudah habis." }),
    /Batas revisi paket/i,
  );

  // 11. UMKM1 konfirmasi selesai -> completed & komisi tercatat sebagai earned
  const completed = await completeOrder(umkm1, order.id);
  assert.equal(completed.status, "completed");
  assert.equal(completed.commissionStatus, "earned");

  // Konfirmasi ganda ditolak
  await assert.rejects(() => completeOrder(umkm1, order.id), /sudah dikonfirmasi selesai/i);

  // UMKM tidak menerima detail internal commissionEntry
  const umkmView = await getOrderDetail(umkm1, order.id);
  assert.equal(umkmView?.commissionEntry, null);

  // Mahasiswa pemilik menerima commissionEntry miliknya
  const stuView = await getOrderDetail(student1, order.id);
  assert.equal(stuView?.commissionEntry?.orderId, order.id);

  // 12. UMKM1 kirim ulasan -> berhasil, lalu ulasan ganda ditolak
  const rev = await submitReview(umkm1, order.id, {
    rating: 5,
    comment: "Pengerjaan cepat, brief diikuti dengan baik, dan hasil memuaskan.",
  });
  assert.equal(rev.rating, 5);
  await assert.rejects(
    () => submitReview(umkm1, order.id, { rating: 4, comment: "Mencoba mengirim ulasan kedua." }),
    /sudah memiliki ulasan/i,
  );

  // 13. Verifikasi riwayat perubahan status lengkap tercatat
  detail = await getOrderDetail(admin1, order.id);
  assert.ok((detail?.history.length ?? 0) >= 8);

  setRepoOverride(null);
});
