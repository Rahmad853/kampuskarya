import test from "node:test";
import assert from "node:assert/strict";
import {
  orderBriefSchema,
  registerSchema,
  reviewSchema,
  servicePackageSchema,
  studentProfileSchema,
  umkmProfileSchema,
  validate,
} from "../src/lib/validators";

test("registrasi menolak peran admin, kata sandi kurang dari 8 karakter, dan tanpa persetujuan Syarat & Privasi", () => {
  const adminAttempt = validate(registerSchema, {
    displayName: "Admin Palsu",
    email: "palsu@example.com",
    role: "admin",
    password: "password123",
    confirmPassword: "password123",
    acceptedTerms: true,
  });
  assert.equal(adminAttempt.ok, false);

  const weakPass = validate(registerSchema, {
    displayName: "Budi UMKM",
    email: "budi@example.com",
    role: "umkm",
    password: "123",
    confirmPassword: "123",
    acceptedTerms: true,
  });
  assert.equal(weakPass.ok, false);

  const noConsent = validate(registerSchema, {
    displayName: "Kedai Kopi Maju",
    email: "kopi@example.com",
    role: "umkm",
    password: "password123",
    confirmPassword: "password123",
    acceptedTerms: false,
  });
  assert.equal(noConsent.ok, false);

  const valid = validate(registerSchema, {
    displayName: "Kedai Kopi Maju",
    email: "kopi@example.com",
    role: "umkm",
    password: "password123",
    confirmPassword: "password123",
    acceptedTerms: true,
  });
  assert.equal(valid.ok, true);
});

test("paket layanan menolak batas revisi melebihi 5 (tidak boleh tanpa batas) dan harga terlalu rendah", () => {
  const unlimitedRev = validate(servicePackageSchema, {
    id: "pkg-1",
    tier: "basic",
    name: "Paket Dasar",
    description: "Desain poster promosi UMKM.",
    price: 50000,
    durationDays: 2,
    revisions: 99,
    dpPercent: 50,
    features: ["File PNG HD"],
  });
  assert.equal(unlimitedRev.ok, false);

  const tooCheap = validate(servicePackageSchema, {
    id: "pkg-2",
    tier: "basic",
    name: "Paket Murah",
    description: "Desain poster.",
    price: 500,
    durationDays: 2,
    revisions: 1,
    dpPercent: 50,
    features: ["File PNG"],
  });
  assert.equal(tooCheap.ok, false);
});

test("formulir brief standar memvalidasi 12 field wajib dan menolak tenggat masa lalu", () => {
  const tomorrow = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
  const validBrief = validate(orderBriefSchema, {
    title: "Poster Promo Kopi Susu",
    serviceType: "Desain Promosi",
    description: "Poster promosi minuman kopi susu gula aren untuk mahasiswa kampus.",
    goal: "Meningkatkan penjualan harian di kedai.",
    references: [],
    referenceLinks: [],
    outputFormat: "A4 PDF & Feed IG PNG",
    requiredText: "Kopi Susu Gula Aren Rp15.000",
    colorConcept: "Putih dan navy minimalis",
    deadline: tomorrow,
    packageName: "Paket Dasar",
    revisionLimit: 1,
    notes: "Sertakan ruang QR code.",
  });
  assert.equal(validBrief.ok, true);

  const pastBrief = validate(orderBriefSchema, {
    title: "Poster Lama",
    serviceType: "Desain Promosi",
    description: "Poster promosi untuk acara kemarin yang sudah lewat.",
    goal: "Promosi.",
    references: [],
    referenceLinks: [],
    outputFormat: "PNG",
    requiredText: "Promo",
    colorConcept: "Biru",
    deadline: "2020-01-01",
    packageName: "Paket Dasar",
    revisionLimit: 1,
    notes: "",
  });
  assert.equal(pastBrief.ok, false);

  const xssLinkBrief = validate(orderBriefSchema, {
    title: "Poster Promo Kopi",
    serviceType: "Desain Promosi",
    description: "Poster promosi minuman kopi susu gula aren untuk UMKM.",
    goal: "Promosi harian.",
    references: [],
    referenceLinks: ["javascript:alert(document.domain)"],
    outputFormat: "PNG",
    requiredText: "Kopi Susu",
    colorConcept: "Navy",
    deadline: tomorrow,
    packageName: "Paket Dasar",
    revisionLimit: 1,
    notes: "",
  });
  assert.equal(xssLinkBrief.ok, false);

  const safeLinkBrief = validate(orderBriefSchema, {
    title: "Poster Promo Kopi",
    serviceType: "Desain Promosi",
    description: "Poster promosi minuman kopi susu gula aren untuk UMKM.",
    goal: "Promosi harian.",
    references: [],
    referenceLinks: ["https://example.com/referensi-poster"],
    outputFormat: "PNG",
    requiredText: "Kopi Susu",
    colorConcept: "Navy",
    deadline: tomorrow,
    packageName: "Paket Dasar",
    revisionLimit: 1,
    notes: "",
  });
  assert.equal(safeLinkBrief.ok, true);
});

test("ulasan hanya menerima rating 1 sampai 5", () => {
  assert.equal(validate(reviewSchema, { rating: 6, comment: "Bagus sekali hasilnya." }).ok, false);
  assert.equal(validate(reviewSchema, { rating: 0, comment: "Kurang sesuai." }).ok, false);
  assert.equal(validate(reviewSchema, { rating: 5, comment: "Hasil rapi dan sesuai brief." }).ok, true);
});

test("profil mahasiswa dan UMKM nasional menerima universitas, fakultas, dan provinsi dari seluruh Indonesia tanpa NIM", () => {
  const stu = validate(studentProfileSchema, {
    fullName: "Nadia Rahmawati",
    university: "Universitas Brawijaya",
    faculty: "Fakultas Ilmu Sosial dan Ilmu Politik",
    major: "Ilmu Komunikasi",
    city: "Malang",
    province: "Jawa Timur",
    bio: "Mahasiswa fokus branding dan konten digital untuk UMKM di seluruh Indonesia.",
    skills: ["Desain Grafis", "Pembuatan Website"],
  });
  assert.equal(stu.ok, true);

  const umkm = validate(umkmProfileSchema, {
    businessName: "Butik Hijab Nirmala",
    ownerName: "Dewi Anggraini",
    businessType: "Fashion & Busana",
    description: "UMKM busana muslimah dan hijab harian pengiriman nasional.",
    city: "Bandung",
    province: "Jawa Barat",
  });
  assert.equal(umkm.ok, true);
});
