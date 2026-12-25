/**
 * Script bootstrap Firebase untuk KampusKarya.
 *
 * Cara pakai:
 *   1. Set GOOGLE_APPLICATION_CREDENTIALS menunjuk ke file service-account.json
 *   2. Set SEED_ADMIN_EMAIL dan SEED_ADMIN_PASSWORD di environment
 *   3. Jalankan:
 *        npm run seed:firebase           (membuat akun Admin + 5 kategori awal)
 *        npm run seed:firebase -- --demo (tambahan data contoh berlabel DEMO)
 */

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { buildDemoSeed, DEMO_PASSWORD } from "../src/data/demo/seed";
import { COLLECTIONS } from "../src/lib/collections";
import { nowISO } from "../src/lib/utils";
import fs from "node:fs";

async function main() {
  const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!credPath || !fs.existsSync(credPath)) {
    console.error("ERROR: Set environment variable GOOGLE_APPLICATION_CREDENTIALS ke path file service-account.json.");
    process.exit(1);
  }

  const serviceAccount = JSON.parse(fs.readFileSync(credPath, "utf8"));
  const app = getApps()[0] ?? initializeApp({ credential: cert(serviceAccount) });
  const auth = getAuth(app);
  const db = getFirestore(app);

  const adminEmail = (process.env.SEED_ADMIN_EMAIL ?? "admin@kampuskarya.id").trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.length < 8) {
    console.error("ERROR: Set SEED_ADMIN_PASSWORD (minimal 8 karakter) sebelum menjalankan seed.");
    process.exit(1);
  }

  // 1. Buat / perbarui akun admin pertama
  let adminUid: string;
  try {
    const existing = await auth.getUserByEmail(adminEmail);
    adminUid = existing.uid;
    console.log(`Akun Admin sudah ada: ${adminEmail} (${adminUid})`);
  } catch {
    const created = await auth.createUser({
      email: adminEmail,
      password: adminPassword,
      displayName: "Admin KampusKarya",
    });
    adminUid = created.uid;
    console.log(`Akun Admin dibuat: ${adminEmail} (${adminUid})`);
  }

  const now = nowISO();
  await db.collection(COLLECTIONS.users).doc(adminUid).set(
    {
      id: adminUid,
      email: adminEmail,
      displayName: "Admin KampusKarya",
      role: "admin",
      status: "active",
      createdAt: now,
      updatedAt: now,
    },
    { merge: true },
  );

  // 2. Seed kategori awal
  const demo = buildDemoSeed();
  const categories = demo.collections[COLLECTIONS.categories] as Array<{ id: string }>;
  for (const cat of categories) {
    await db.collection(COLLECTIONS.categories).doc(cat.id).set({ ...cat, isDemo: false }, { merge: true });
  }
  console.log(`${categories.length} kategori awal berhasil disemai.`);

  // 3. Opsional: seed data DEMO bila flag --demo diberikan
  if (process.argv.includes("--demo")) {
    console.log("Menyemai data contoh DEMO...");
    for (const acc of demo.accounts) {
      try {
        await auth.getUser(acc.uid);
      } catch {
        await auth.createUser({
          uid: acc.uid,
          email: acc.email,
          password: DEMO_PASSWORD,
          displayName: acc.name,
        });
      }
    }
    for (const [col, docs] of Object.entries(demo.collections)) {
      for (const doc of docs as Array<{ id: string }>) {
        await db.collection(col).doc(doc.id).set(doc, { merge: true });
      }
    }
    console.log("Seluruh data contoh DEMO berhasil disemai ke Firestore.");
  }

  console.log("Selesai.");
}

main().catch((err) => {
  console.error("Seed gagal:", err);
  process.exit(1);
});
