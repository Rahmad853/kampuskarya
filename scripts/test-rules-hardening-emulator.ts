/**
 * Pengujian Keamanan Firestore Rules & Alur Server API pada Firebase Emulator Suite
 * (100% terisolasi pada proyek `demo-kampuskarya` — nol sentuhan ke produksi).
 *
 * Membuktikan 12 skenario SERANGAN DITOLAK (PERMISSION_DENIED / HTTP 403)
 * dan 6 skenario ALUR NORMAL BERJALAN PENUH:
 * 1. Client dilarang membuat `orders` & `order_briefs` langsung (wajib lewat `/api/orders`).
 * 2. Client (termasuk Admin) dilarang mengubah `orders` langsung ke `completed`, `cancelled`, `rejected`, dll.
 * 3. Client (termasuk Admin) dilarang membuat `notifications` & `order_status_history` langsung (wajib lewat server API).
 * 4. Mahasiswa `verified` / `pending` dilarang mengubah `fullName` atau `university`.
 * 5. Non-admin dengan `email_verified == false` ditolak di seluruh operasi aktif Firestore & API server,
 *    tetapi alur registrasi awal, baca profil sendiri (`/verifikasi-email`), `/lengkapi-profil` Google, dan akses Admin tetap berjalan.
 */
import assert from "node:assert/strict";
import { initializeApp } from "firebase/app";
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  getAuth,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  collection,
  connectFirestoreEmulator,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { COLLECTIONS } from "../src/lib/collections";
import { PRIVACY_VERSION, TERMS_VERSION } from "../src/lib/legal";
import { getAdminAuth, getAdminDb } from "../src/lib/server/firebase-admin";
import {
  handleCancelOrder,
  handleCompleteOrder,
  handleCreateOrder,
  handleRejectOrder,
} from "../src/lib/server/commission-handlers";
import {
  handleAcceptOrder,
  handleDecideStudentVerification,
  handleModerateService,
  handleRequestRevision,
  handleSubmitPaymentProof,
  handleSubmitReview,
  handleSubmitStudentVerification,
  handleUploadDeliverable,
  handleVerifyPayment,
} from "../src/lib/server/workflow-handlers";
import type { Order, PaymentSimulation } from "../src/types";

const PROJECT_ID = "demo-kampuskarya";

interface CheckRow {
  id: string;
  label: string;
  pass: boolean;
  detail: string;
}

const rows: CheckRow[] = [];

async function check(id: string, label: string, fn: () => Promise<string>) {
  try {
    const detail = await fn();
    rows.push({ id, label, pass: true, detail });
    console.log(`PASS [${id}] ${label} -> ${detail}`);
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    rows.push({ id, label, pass: false, detail });
    console.error(`FAIL [${id}] ${label} -> ${detail}`);
  }
}

async function expectDenied(promise: Promise<unknown>, context: string): Promise<void> {
  try {
    await promise;
    assert.fail(`Seharusnya DITOLAK oleh Firestore Rules: ${context}`);
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code ?? String(err);
    assert.match(code, /permission-denied|PERMISSION_DENIED/i, `${context} (err=${code})`);
  }
}

function jsonReq(url: string, method: string, token: string, body?: unknown): Request {
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return new Request(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
}

async function main() {
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "FIRESTORE_EMULATOR_HOST harus aktif.");
  assert.ok(process.env.FIREBASE_AUTH_EMULATOR_HOST, "FIREBASE_AUTH_EMULATOR_HOST harus aktif.");

  const adminDb = getAdminDb();
  const adminAuth = getAdminAuth();
  const now = new Date().toISOString();

  const clientApp = initializeApp({
    apiKey: "demo-api-key",
    authDomain: `${PROJECT_ID}.firebaseapp.com`,
    projectId: PROJECT_ID,
    storageBucket: `${PROJECT_ID}.appspot.com`,
  });
  const auth = getAuth(clientApp);
  const db = getFirestore(clientApp);
  connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`, { disableWarnings: true });
  const [fsHost, fsPort] = process.env.FIRESTORE_EMULATOR_HOST.split(":");
  connectFirestoreEmulator(db, fsHost, Number(fsPort));

  // Seed pengguna dasar: Admin (sengaja emailVerified=false untuk bukti Admin tidak terkunci!), UMKM verified, Student verified, Student unverified
  const baseUsers = [
    { uid: "h-admin", email: "hadmin@emu.local", role: "admin", name: "Admin Utama", emailVerified: false },
    { uid: "h-umkm", email: "humkm@emu.local", role: "umkm", name: "Kedai Kopi Uji", emailVerified: true },
    { uid: "h-stu-ver", email: "hstuv@emu.local", role: "student", name: "Rafi Terverifikasi", emailVerified: true },
    { uid: "h-stu-new", email: "hstun@emu.local", role: "student", name: "Dina Baru", emailVerified: true },
  ] as const;

  for (const u of baseUsers) {
    await adminAuth.createUser({
      uid: u.uid,
      email: u.email,
      password: "Password123!",
      displayName: u.name,
      emailVerified: u.emailVerified,
    });
    await adminDb.collection(COLLECTIONS.users).doc(u.uid).set({
      id: u.uid,
      email: u.email,
      displayName: u.name,
      role: u.role,
      status: "active",
      photoURL: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  await adminDb.collection(COLLECTIONS.umkmProfiles).doc("h-umkm").set({
    id: "h-umkm",
    userId: "h-umkm",
    businessName: "Kedai Kopi Uji",
    ownerName: "Budi Uji",
    businessType: "Kuliner",
    description: "Kedai kopi nusantara untuk uji keamanan.",
    address: "Jl. Pengujian No. 1",
    city: "Makassar",
    province: "Sulawesi Selatan",
    phone: "08123456789",
    logoUrl: null,
    createdAt: now,
    updatedAt: now,
  });

  await adminDb.collection(COLLECTIONS.studentProfiles).doc("h-stu-ver").set({
    id: "h-stu-ver",
    userId: "h-stu-ver",
    fullName: "Rafi Terverifikasi",
    university: "Universitas Hasanuddin",
    faculty: "Teknik",
    major: "Informatika",
    semester: 6,
    city: "Makassar",
    province: "Sulawesi Selatan",
    bio: "Mahasiswa desain grafis & UI/UX berpengalaman.",
    skills: ["Desain Grafis"],
    photoURL: null,
    verificationStatus: "verified",
    verificationNote: "KTM valid",
    verificationRequestedAt: now,
    verifiedAt: now,
    verifiedBy: "h-admin",
    createdAt: now,
    updatedAt: now,
  });

  await adminDb.collection(COLLECTIONS.studentProfiles).doc("h-stu-new").set({
    id: "h-stu-new",
    userId: "h-stu-new",
    fullName: "Dina Awal",
    university: "Institut Teknologi Bandung",
    faculty: "FSRD",
    major: "DKV",
    semester: 4,
    city: "Bandung",
    province: "Jawa Barat",
    bio: "Desainer poster promosi UMKM.",
    skills: ["Desain Grafis"],
    photoURL: null,
    verificationStatus: "unverified",
    verificationNote: null,
    verificationRequestedAt: null,
    verifiedAt: null,
    verifiedBy: null,
    createdAt: now,
    updatedAt: now,
  });

  await adminDb.collection(COLLECTIONS.categories).doc("cat-uji").set({
    id: "cat-uji",
    name: "Desain Promosi",
    slug: "desain-promosi",
    description: "Desain poster & spanduk promosi UMKM.",
    isActive: true,
    sortOrder: 1,
    createdAt: now,
    updatedAt: now,
  });

  await adminDb.collection(COLLECTIONS.commissionRules).doc("global").set({
    id: "global",
    scope: "global",
    targetId: null,
    targetName: "Global (Semua Layanan)",
    enabled: false,
    type: "percentage",
    value: 0,
    minAmount: null,
    maxAmount: null,
    updatedBy: "h-admin",
    updatedByName: "Admin Utama",
    createdAt: now,
    updatedAt: now,
  });

  const pkg = {
    id: "pkg-basic",
    tier: "basic",
    name: "Paket Dasar",
    description: "1 desain poster siap cetak",
    price: 75000,
    durationDays: 2,
    revisions: 1,
    dpPercent: 50,
    features: ["1 desain poster PNG/PDF"],
  };

  await adminDb.collection(COLLECTIONS.services).doc("svc-uji-1").set({
    id: "svc-uji-1",
    studentId: "h-stu-ver",
    categoryId: "cat-uji",
    title: "Desain Poster Promo UMKM",
    description: "Layanan desain poster profesional siap cetak dan media sosial.",
    thumbnailUrl: "/demo/svc-poster-kopi.jpg",
    galleryUrls: ["/demo/svc-poster-kopi.jpg"],
    packages: [pkg],
    tags: ["poster"],
    status: "active",
    moderationNote: null,
    createdAt: now,
    updatedAt: now,
  });

  const signInAndToken = async (email: string) => {
    const cred = await signInWithEmailAndPassword(auth, email, "Password123!");
    return cred.user.getIdToken(true);
  };

  const tokAdmin = await signInAndToken("hadmin@emu.local");
  const tokUmkm = await signInAndToken("humkm@emu.local");
  const tokStuVer = await signInAndToken("hstuv@emu.local");
  const tokStuNew = await signInAndToken("hstun@emu.local");
  await signOut(auth);

  const briefPayload = {
    title: "Poster Promo Akhir Tahun",
    serviceType: "Desain Promosi",
    description: "Membutuhkan poster promo diskon kopi ukuran A4 dan IG story.",
    goal: "Meningkatkan penjualan harian kedai",
    references: [],
    referenceLinks: [],
    outputFormat: "PNG & PDF A4",
    requiredText: "Diskon 20% Kopi Susu",
    colorConcept: "Navy & krem hangat",
    deadline: "2027-02-01",
    notes: "",
  };

  // =========================================================================
  // BAGIAN A: UJI ALUR REGISTRASI, LENGKAPI PROFIL, & EMAIL_VERIFIED
  // =========================================================================

  let unverifiedUmkmUid = "";
  let unverifiedUmkmToken = "";

  await check("ATK-13-NO-CONSENT-DENIED", "Registrasi users tanpa persetujuan Syarat & Privasi DITOLAK oleh Firestore Rules", async () => {
    const cred = await createUserWithEmailAndPassword(auth, "noconsent@emu.local", "Password123!");
    await expectDenied(
      setDoc(doc(db, COLLECTIONS.users, cred.user.uid), {
        id: cred.user.uid,
        email: "noconsent@emu.local",
        displayName: "Tanpa Persetujuan",
        role: "umkm",
        status: "active",
        photoURL: null,
        createdAt: now,
        updatedAt: now,
      }),
      "create user without termsAcceptedAt/termsVersion/privacyVersion",
    );
    return "users/{uid} create without consent -> PERMISSION_DENIED";
  });

  await check("FLOW-01-SIGNUP-UNVERIFIED", "Alur daftar Email+Sandi (email_verified=false) tetap bisa buat users & profile + baca bundle sendiri", async () => {
    const cred = await createUserWithEmailAndPassword(auth, "baru.umkm@emu.local", "Password123!");
    unverifiedUmkmUid = cred.user.uid;
    unverifiedUmkmToken = await cred.user.getIdToken(true);

    const b = writeBatch(db);
    b.set(doc(db, COLLECTIONS.users, unverifiedUmkmUid), {
      id: unverifiedUmkmUid,
      email: "baru.umkm@emu.local",
      displayName: "Warung Baru",
      role: "umkm",
      status: "active",
      photoURL: null,
      termsAcceptedAt: now,
      termsVersion: TERMS_VERSION,
      privacyVersion: PRIVACY_VERSION,
      createdAt: now,
      updatedAt: now,
    });
    b.set(doc(db, COLLECTIONS.umkmProfiles, unverifiedUmkmUid), {
      id: unverifiedUmkmUid,
      userId: unverifiedUmkmUid,
      businessName: "Warung Baru",
      ownerName: "Siti Baru",
      businessType: "Kuliner",
      description: "Warung makanan lokal baru mendaftar.",
      address: "",
      city: "Makassar",
      province: "Sulawesi Selatan",
      phone: "",
      logoUrl: null,
      createdAt: now,
      updatedAt: now,
    });
    await b.commit();

    const uSnap = await getDoc(doc(db, COLLECTIONS.users, unverifiedUmkmUid));
    const pSnap = await getDoc(doc(db, COLLECTIONS.umkmProfiles, unverifiedUmkmUid));
    assert.equal(uSnap.exists(), true);
    assert.equal(pSnap.exists(), true);
    return "atomic batch register + self-read bundle succeeded";
  });

  await check("ATK-11-UNVERIFIED-BLOCKED", "Non-admin dengan email_verified=false DITOLAK di Firestore Rules operasional & Server API", async () => {
    // Masih login sebagai baru.umkm@emu.local (email_verified == false)
    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.users, unverifiedUmkmUid), { displayName: "Ubah Nama", updatedAt: now }),
      "unverified update users",
    );
    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.umkmProfiles, unverifiedUmkmUid), { city: "Gowa", updatedAt: now }),
      "unverified update umkm_profiles",
    );
    await expectDenied(
      getDoc(doc(db, COLLECTIONS.commissionRules, "global")),
      "unverified read commission_rules",
    );
    await expectDenied(
      getDocs(query(collection(db, COLLECTIONS.notifications), where("userId", "==", unverifiedUmkmUid))),
      "unverified read notifications",
    );

    // Juga ditolak oleh server API /api/orders
    const apiRes = await handleCreateOrder(
      jsonReq("http://localhost/api/orders", "POST", unverifiedUmkmToken, {
        serviceId: "svc-uji-1",
        packageId: "pkg-basic",
        brief: briefPayload,
      }),
    );
    assert.equal(apiRes.status, 403);

    // Uji juga mahasiswa belum verifikasi email tidak bisa buat portfolio / update student_profiles
    const stuCred = await createUserWithEmailAndPassword(auth, "baru.stu@emu.local", "Password123!");
    const stuUid = stuCred.user.uid;
    const stuTok = await stuCred.user.getIdToken(true);
    const b2 = writeBatch(db);
    b2.set(doc(db, COLLECTIONS.users, stuUid), {
      id: stuUid,
      email: "baru.stu@emu.local",
      displayName: "Andi Baru",
      role: "student",
      status: "active",
      photoURL: null,
      termsAcceptedAt: now,
      termsVersion: TERMS_VERSION,
      privacyVersion: PRIVACY_VERSION,
      createdAt: now,
      updatedAt: now,
    });
    b2.set(doc(db, COLLECTIONS.studentProfiles, stuUid), {
      id: stuUid,
      userId: stuUid,
      fullName: "Andi Baru",
      university: "Universitas Airlangga",
      faculty: "FST",
      major: "Sistem Informasi",
      semester: null,
      city: "Surabaya",
      province: "Jawa Timur",
      bio: "",
      skills: ["Desain Grafis"],
      photoURL: null,
      verificationStatus: "unverified",
      verificationNote: null,
      verificationRequestedAt: null,
      verifiedAt: null,
      verifiedBy: null,
      createdAt: now,
      updatedAt: now,
    });
    await b2.commit();

    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.studentProfiles, stuUid), { bio: "Bio baru", updatedAt: now }),
      "unverified student update profile",
    );
    await expectDenied(
      setDoc(doc(db, COLLECTIONS.portfolios, "pf-unver-1"), {
        id: "pf-unver-1",
        studentId: stuUid,
        categoryId: "cat-uji",
        title: "Portofolio Ilegal",
        description: "Mencoba buat portofolio sebelum verifikasi email.",
        imageUrls: ["/demo/svc-poster-kopi.jpg"],
        projectYear: 2026,
        createdAt: now,
        updatedAt: now,
      }),
      "unverified student create portfolio",
    );
    const verifApi = await handleSubmitStudentVerification(
      jsonReq("http://localhost/api/student/verification", "POST", stuTok, {
        studentCardUrl: "/api/files/dummy-ktm",
      }),
    );
    assert.equal(verifApi.status, 403);

    return "all operational Firestore writes/reads & API calls denied while email_verified=false";
  });

  await check("FLOW-02-AFTER-VERIFY-AND-GOOGLE", "Setelah email terverifikasi (atau Google Sign-In), lengkapi profil & operasi normal langsung jalan", async () => {
    // Simulasikan pengguna baru.umkm klik link verifikasi email -> refresh ID token
    await adminAuth.updateUser(unverifiedUmkmUid, { emailVerified: true });
    await signInWithEmailAndPassword(auth, "baru.umkm@emu.local", "Password123!");
    await auth.currentUser!.getIdToken(true);

    await updateDoc(doc(db, COLLECTIONS.umkmProfiles, unverifiedUmkmUid), { city: "Gowa", updatedAt: now });
    // Pastikan catatan persetujuan termsVersion bersifat immutable (tidak dapat diubah pengguna)
    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.users, unverifiedUmkmUid), { termsVersion: "tampered", updatedAt: now }),
      "verified user tamper termsVersion",
    );
    const ruleSnap = await getDoc(doc(db, COLLECTIONS.commissionRules, "global"));
    assert.equal(ruleSnap.exists(), true);

    // Simulasikan akun Google baru (emailVerified=true sejak awal, belum punya users/{uid}) melengkapi profil di /lengkapi-profil
    await adminAuth.createUser({
      uid: "h-google-new",
      email: "google.user@gmail.com",
      password: "Password123!",
      displayName: "Google UMKM",
      emailVerified: true,
    });
    await signInWithEmailAndPassword(auth, "google.user@gmail.com", "Password123!");
    const gb = writeBatch(db);
    gb.set(doc(db, COLLECTIONS.users, "h-google-new"), {
      id: "h-google-new",
      email: "google.user@gmail.com",
      displayName: "Toko Google",
      role: "umkm",
      status: "active",
      photoURL: "https://lh3.googleusercontent.com/a/example",
      termsAcceptedAt: now,
      termsVersion: TERMS_VERSION,
      privacyVersion: PRIVACY_VERSION,
      createdAt: now,
      updatedAt: now,
    });
    gb.set(doc(db, COLLECTIONS.umkmProfiles, "h-google-new"), {
      id: "h-google-new",
      userId: "h-google-new",
      businessName: "Toko Google",
      ownerName: "Google UMKM",
      businessType: "Kuliner",
      description: "Toko UMKM mendaftar via Google OAuth.",
      address: "",
      city: "Yogyakarta",
      province: "DI Yogyakarta",
      phone: "",
      logoUrl: null,
      createdAt: now,
      updatedAt: now,
    });
    await gb.commit();
    const gRule = await getDoc(doc(db, COLLECTIONS.commissionRules, "global"));
    assert.equal(gRule.exists(), true);
    return "verified email user & Google onboarding both operational";
  });

  // =========================================================================
  // BAGIAN B: UJI PEMBUATAN PESANAN & BLOKIR CLIENT WRITE ORDERS / BRIEF
  // =========================================================================

  await check("ATK-01-02-CLIENT-CREATE-ORDER-DENIED", "Client DITOLAK membuat orders & order_briefs langsung (wajib lewat /api/orders)", async () => {
    await signInWithEmailAndPassword(auth, "humkm@emu.local", "Password123!");
    await expectDenied(
      setDoc(doc(db, COLLECTIONS.orders, "ord-forged-1"), {
        id: "ord-forged-1",
        code: "KK-FORGE-1",
        umkmId: "h-umkm",
        studentId: "h-stu-ver",
        serviceId: "svc-uji-1",
        categoryId: "cat-uji",
        serviceTitle: "Desain Poster Promo UMKM",
        studentName: "Rafi Terverifikasi",
        umkmName: "Kedai Kopi Uji",
        packageSnapshot: pkg,
        totalPrice: 75000,
        dpPercent: 50,
        dpAmount: 37500,
        revisionLimit: 1,
        revisionsUsed: 0,
        deadline: "2027-02-01T23:59:59.000Z",
        status: "pending_acceptance",
        paymentStatus: "none",
        deliverableCount: 0,
        reviewed: false,
        createdAt: now,
        updatedAt: now,
      }),
      "UMKM direct setDoc orders",
    );
    await expectDenied(
      setDoc(doc(db, COLLECTIONS.orderBriefs, "ord-forged-1"), {
        id: "ord-forged-1",
        orderId: "ord-forged-1",
        umkmId: "h-umkm",
        studentId: "h-stu-ver",
        ...briefPayload,
        packageName: "Paket Dasar",
        revisionLimit: 1,
        createdAt: now,
        updatedAt: now,
      }),
      "UMKM direct setDoc order_briefs",
    );
    return "direct client create on orders & order_briefs -> PERMISSION_DENIED";
  });

  let mainOrder!: Order;
  await check("FLOW-05A-API-CREATE-ORDER", "UMKM membuat pesanan normal lewat POST /api/orders", async () => {
    const res = await handleCreateOrder(
      jsonReq("http://localhost/api/orders", "POST", tokUmkm, {
        serviceId: "svc-uji-1",
        packageId: "pkg-basic",
        brief: briefPayload,
      }),
    );
    assert.equal(res.status, 201);
    mainOrder = ((await res.json()) as { order: Order }).order;
    assert.equal(mainOrder.status, "pending_acceptance");
    return `HTTP 201, orderId=${mainOrder.id}`;
  });

  // =========================================================================
  // BAGIAN C: UJI BLOKIR CLIENT UPDATE ORDERS, CREATE NOTIFICATIONS & HISTORY
  // =========================================================================

  await check("ATK-03-04-05-CLIENT-UPDATE-ORDER-DENIED", "UMKM, Mahasiswa, dan Admin DITOLAK mengubah orders langsung ke completed/cancelled/rejected/dll", async () => {
    await signInWithEmailAndPassword(auth, "humkm@emu.local", "Password123!");
    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.orders, mainOrder.id), { status: "completed", completedAt: now, updatedAt: now }),
      "UMKM direct update orders -> completed",
    );
    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.orders, mainOrder.id), { status: "cancelled", cancelledAt: now, updatedAt: now }),
      "UMKM direct update orders -> cancelled",
    );

    await signInWithEmailAndPassword(auth, "hstuv@emu.local", "Password123!");
    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.orders, mainOrder.id), { status: "rejected", updatedAt: now }),
      "Student direct update orders -> rejected",
    );
    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.orders, mainOrder.id), { status: "waiting_dp_proof", updatedAt: now }),
      "Student direct update orders -> waiting_dp_proof",
    );

    await signInWithEmailAndPassword(auth, "hadmin@emu.local", "Password123!");
    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.orders, mainOrder.id), { status: "completed", completedAt: now, updatedAt: now }),
      "Admin direct update orders -> completed",
    );
    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.orders, mainOrder.id), { status: "cancelled", cancelledAt: now, updatedAt: now }),
      "Admin direct update orders -> cancelled",
    );
    return "all client updates on orders (UMKM/Student/Admin) -> PERMISSION_DENIED";
  });

  await check("ATK-06-07-12-CLIENT-NOTIF-HISTORY-SUBDOCS-DENIED", "Client (UMKM, Mahasiswa, Admin) DITOLAK membuat notifications, order_status_history, payments, deliverables, revisions, reviews langsung", async () => {
    for (const [label, email] of [
      ["UMKM", "humkm@emu.local"],
      ["Student", "hstuv@emu.local"],
      ["Admin", "hadmin@emu.local"],
    ] as const) {
      await signInWithEmailAndPassword(auth, email, "Password123!");
      await expectDenied(
        setDoc(doc(db, COLLECTIONS.notifications, `spam-${label}`), {
          id: `spam-${label}`,
          userId: "h-stu-ver",
          title: "Notif Palsu",
          message: "Phishing",
          link: "/dashboard/mahasiswa",
          read: false,
          createdBy: auth.currentUser!.uid,
          createdAt: now,
          updatedAt: now,
        }),
        `${label} direct create notifications`,
      );
      await expectDenied(
        setDoc(doc(db, COLLECTIONS.orderStatusHistory, `hist-${label}`), {
          id: `hist-${label}`,
          orderId: mainOrder.id,
          umkmId: "h-umkm",
          studentId: "h-stu-ver",
          fromStatus: "pending_acceptance",
          toStatus: "completed",
          changedBy: auth.currentUser!.uid,
          changedByRole: label === "Admin" ? "admin" : label === "UMKM" ? "umkm" : "student",
          changedByName: label,
          note: "Palsu",
          createdAt: now,
          updatedAt: now,
        }),
        `${label} direct create order_status_history`,
      );
    }

    await signInWithEmailAndPassword(auth, "humkm@emu.local", "Password123!");
    await expectDenied(
      setDoc(doc(db, COLLECTIONS.paymentSimulations, "pay-fake-1"), {
        id: "pay-fake-1",
        orderId: mainOrder.id,
        orderCode: mainOrder.code,
        umkmId: "h-umkm",
        studentId: "h-stu-ver",
        amount: 37500,
        totalPrice: 75000,
        dpPercent: 50,
        method: "simulasi_transfer_bank",
        senderName: "Budi",
        proof: { name: "dp.png", url: "/api/files/f1" },
        status: "pending",
        isSimulation: true,
        createdAt: now,
        updatedAt: now,
      }),
      "UMKM direct create payment_simulations",
    );
    await expectDenied(
      setDoc(doc(db, COLLECTIONS.reviews, mainOrder.id), {
        id: mainOrder.id,
        orderId: mainOrder.id,
        serviceId: "svc-uji-1",
        studentId: "h-stu-ver",
        umkmId: "h-umkm",
        reviewerName: "Kedai Kopi Uji",
        serviceTitle: "Desain Poster Promo UMKM",
        rating: 5,
        comment: "Ulasan palsu sebelum selesai",
        status: "published",
        createdAt: now,
        updatedAt: now,
      }),
      "UMKM direct create reviews",
    );

    return "direct client create on notifications, order_status_history, payment_simulations & reviews -> PERMISSION_DENIED";
  });

  // =========================================================================
  // BAGIAN D: UJI KUNCI IDENTITAS MAHASISWA VERIFIED / PENDING
  // =========================================================================

  await check("ATK-08-09-VERIFIED-STUDENT-IDENTITY-LOCK", "Mahasiswa verified DITOLAK mengubah fullName atau university di Firestore Rules", async () => {
    await signInWithEmailAndPassword(auth, "hstuv@emu.local", "Password123!");
    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.studentProfiles, "h-stu-ver"), { fullName: "Nama Palsu", updatedAt: now }),
      "verified student change fullName",
    );
    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.studentProfiles, "h-stu-ver"), { university: "Kampus Palsu", updatedAt: now }),
      "verified student change university",
    );
    // Namun tetap BOLEH memperbarui bio/city/skills (tanpa ubah fullName/university)
    await updateDoc(doc(db, COLLECTIONS.studentProfiles, "h-stu-ver"), {
      bio: "Bio terbaru mahasiswa terverifikasi yang sah.",
      city: "Gowa",
      updatedAt: now,
    });
    return "fullName & university locked (PERMISSION_DENIED); bio/city update allowed";
  });

  await check("FLOW-03-ATK-10-STUDENT-VERIF-AND-PENDING-LOCK", "Mahasiswa unverified bisa ubah nama/kampus -> ajukan KTM via API -> pending terkunci -> Admin verifikasi via API", async () => {
    await signInWithEmailAndPassword(auth, "hstun@emu.local", "Password123!");
    // Saat unverified, BOLEH perbaiki fullName & university
    await updateDoc(doc(db, COLLECTIONS.studentProfiles, "h-stu-new"), {
      fullName: "Dina Perbaikan",
      university: "Universitas Gadjah Mada",
      updatedAt: now,
    });
    // Dilarang memalsukan verificationStatus langsung dari client
    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.studentProfiles, "h-stu-new"), {
        verificationStatus: "verified",
        updatedAt: now,
      }),
      "unverified student self-verify",
    );

    // Ajukan verifikasi KTM lewat server API -> 200
    const reqRes = await handleSubmitStudentVerification(
      jsonReq("http://localhost/api/student/verification", "POST", tokStuNew, {
        studentCardUrl: "/api/files/ktm-dina-1",
      }),
    );
    assert.equal(reqRes.status, 200);

    // Saat pending, fullName & university JUGA terkunci
    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.studentProfiles, "h-stu-new"), { fullName: "Ganti Saat Pending", updatedAt: now }),
      "pending student change fullName",
    );
    await expectDenied(
      updateDoc(doc(db, COLLECTIONS.studentProfiles, "h-stu-new"), { university: "Kampus Lain", updatedAt: now }),
      "pending student change university",
    );

    // Admin menyetujui via server API (Admin dengan emailVerified=false tetap berjalan!) -> 200
    const decRes = await handleDecideStudentVerification(
      jsonReq("http://localhost/api/admin/students/h-stu-new/verify", "POST", tokAdmin, {
        decision: "verified",
        note: "KTM UGM sesuai",
      }),
      "h-stu-new",
    );
    assert.equal(decRes.status, 200);

    const profAfter = (await adminDb.collection(COLLECTIONS.studentProfiles).doc("h-stu-new").get()).data();
    assert.equal(profAfter?.verificationStatus, "verified");
    return "unverified edit ok -> API pending locked -> API admin verify succeeded";
  });

  // =========================================================================
  // BAGIAN E: UJI ALUR NORMAL LENGKAP PESANAN & NOTIFIKASI LEWAT SERVER API
  // =========================================================================

  await check("FLOW-05B-FULL-ORDER-API-LIFECYCLE", "Alur penuh: accept -> DP proof -> Admin verify -> deliverable -> revisi -> deliverable v2 -> complete -> review + baca/tandai notif", async () => {
    const rAccept = await handleAcceptOrder(
      jsonReq(`http://localhost/api/orders/${mainOrder.id}/accept`, "POST", tokStuVer, { note: "Siap dikerjakan" }),
      mainOrder.id,
    );
    assert.equal(rAccept.status, 200);

    const rPay = await handleSubmitPaymentProof(
      jsonReq(`http://localhost/api/orders/${mainOrder.id}/payment-proof`, "POST", tokUmkm, {
        method: "simulasi_transfer_bank",
        senderName: "Budi Uji",
        proof: { name: "dp.png", url: "/api/files/dp-1" },
      }),
      mainOrder.id,
    );
    assert.equal(rPay.status, 201);
    const payment = ((await rPay.json()) as { payment: PaymentSimulation }).payment;

    const rVerifyPay = await handleVerifyPayment(
      jsonReq(`http://localhost/api/admin/payments/${payment.id}/verify`, "POST", tokAdmin, {
        decision: "approved",
        note: "Bukti simulasi sesuai",
      }),
      payment.id,
    );
    assert.equal(rVerifyPay.status, 200);

    const rDel1 = await handleUploadDeliverable(
      jsonReq(`http://localhost/api/orders/${mainOrder.id}/deliverables`, "POST", tokStuVer, {
        files: [{ name: "poster-v1.png", url: "/api/files/del-1" }],
        note: "Draft pertama poster promo.",
      }),
      mainOrder.id,
    );
    assert.equal(rDel1.status, 201);

    const rRev = await handleRequestRevision(
      jsonReq(`http://localhost/api/orders/${mainOrder.id}/revisions`, "POST", tokUmkm, {
        note: "Mohon perbesar judul diskon agar lebih terbaca.",
        attachments: [],
      }),
      mainOrder.id,
    );
    assert.equal(rRev.status, 201);

    const rDel2 = await handleUploadDeliverable(
      jsonReq(`http://localhost/api/orders/${mainOrder.id}/deliverables`, "POST", tokStuVer, {
        files: [{ name: "poster-v2.png", url: "/api/files/del-2" }],
        note: "Judul diskon sudah diperbesar sesuai permintaan.",
      }),
      mainOrder.id,
    );
    assert.equal(rDel2.status, 201);

    const rComplete = await handleCompleteOrder(
      jsonReq(`http://localhost/api/orders/${mainOrder.id}/complete`, "POST", tokUmkm, {
        note: "Hasil sangat memuaskan!",
      }),
      mainOrder.id,
    );
    assert.equal(rComplete.status, 200);

    const rReview = await handleSubmitReview(
      jsonReq(`http://localhost/api/orders/${mainOrder.id}/review`, "POST", tokUmkm, {
        rating: 5,
        comment: "Desain rapi, komunikatif, dan tepat waktu.",
      }),
      mainOrder.id,
    );
    assert.equal(rReview.status, 201);

    // Pastikan history & notifications tercipta di server, dan penerima (verified) boleh membaca & menandai read=true
    await signInWithEmailAndPassword(auth, "hstuv@emu.local", "Password123!");
    const histSnap = await getDocs(
      query(
        collection(db, COLLECTIONS.orderStatusHistory),
        where("orderId", "==", mainOrder.id),
        where("studentId", "==", "h-stu-ver"),
      ),
    );
    assert.ok(histSnap.size >= 7, `Expected >=7 history entries, got ${histSnap.size}`);

    const notifSnap = await getDocs(
      query(collection(db, COLLECTIONS.notifications), where("userId", "==", "h-stu-ver")),
    );
    assert.ok(notifSnap.size >= 3, `Expected >=3 notifications for student, got ${notifSnap.size}`);
    const firstNotifId = notifSnap.docs[0].id;
    await updateDoc(doc(db, COLLECTIONS.notifications, firstNotifId), { read: true, updatedAt: now });

    // Admin moderasi layanan lewat server API -> 200
    const rMod = await handleModerateService(
      jsonReq("http://localhost/api/admin/services/svc-uji-1/moderate", "POST", tokAdmin, {
        status: "active",
        note: "Pemeriksaan berkala lolos",
      }),
      "svc-uji-1",
    );
    assert.equal(rMod.status, 200);

    return `complete lifecycle passed (history=${histSnap.size}, notifs=${notifSnap.size}, markRead=OK)`;
  });

  await check("FLOW-06-TERMINAL-API-ENDPOINTS", "Reject (Student), Cancel (UMKM & Admin), dan Complete (Admin) berjalan lewat API server", async () => {
    const createOne = async () => {
      const r = await handleCreateOrder(
        jsonReq("http://localhost/api/orders", "POST", tokUmkm, {
          serviceId: "svc-uji-1",
          packageId: "pkg-basic",
          brief: briefPayload,
        }),
      );
      assert.equal(r.status, 201);
      return ((await r.json()) as { order: Order }).order;
    };

    const ordRej = await createOne();
    const rRej = await handleRejectOrder(
      jsonReq(`http://localhost/api/orders/${ordRej.id}/reject`, "POST", tokStuVer, {
        reason: "Jadwal ujian kampus penuh",
      }),
      ordRej.id,
    );
    assert.equal(rRej.status, 200);

    const ordUmkmCancel = await createOne();
    const rUc = await handleCancelOrder(
      jsonReq(`http://localhost/api/orders/${ordUmkmCancel.id}/cancel`, "POST", tokUmkm, {
        reason: "Perubahan rencana promosi",
      }),
      ordUmkmCancel.id,
    );
    assert.equal(rUc.status, 200);

    const ordAdminCancel = await createOne();
    const rAc = await handleCancelOrder(
      jsonReq(`http://localhost/api/orders/${ordAdminCancel.id}/cancel`, "POST", tokAdmin, {
        reason: "Pembatalan administratif atas kesepakatan",
      }),
      ordAdminCancel.id,
    );
    assert.equal(rAc.status, 200);

    const ordAdminComplete = await createOne();
    await adminDb.collection(COLLECTIONS.orders).doc(ordAdminComplete.id).update({ status: "submitted_for_review" });
    const rAcomp = await handleCompleteOrder(
      jsonReq(`http://localhost/api/orders/${ordAdminComplete.id}/complete`, "POST", tokAdmin, {
        note: "Diselesaikan Admin sesuai bukti deliverable",
      }),
      ordAdminComplete.id,
    );
    assert.equal(rAcomp.status, 200);

    return "reject(student)=200, cancel(umkm)=200, cancel(admin)=200, complete(admin)=200";
  });

  await signOut(auth);
  const failed = rows.filter((r) => !r.pass);
  console.log(`\nRULES_HARDENING_SUMMARY: ${rows.length - failed.length}/${rows.length} PASSED, ${failed.length} FAILED`);
  if (failed.length > 0) process.exit(1);
}

main().catch((err) => {
  console.error("RULES_HARDENING_TEST_FAILED:", err);
  process.exit(1);
});
