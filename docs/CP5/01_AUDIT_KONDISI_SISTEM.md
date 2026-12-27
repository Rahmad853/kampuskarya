# 01 — Audit Kondisi Repository & Sistem KampusKarya

| Informasi | Keterangan |
| --- | --- |
| **Nama Proyek** | KampusKarya — Digital Service Marketplace Mahasiswa & UMKM |
| **Tanggal Audit** | 27 Desember 2026 |
| **Cabang / Commit Terakhir** | `main` (`9ac6c2e`) |
| **Metode Audit** | Inspeksi langsung kode sumber (*source code*), konfigurasi, aturan keamanan (*security rules*), dan skrip uji di repository |
| **Konsep Resmi** | Marketplace jasa digital berskala nasional yang menghubungkan **mahasiswa** dari berbagai perguruan tinggi di Indonesia (**penyedia jasa**, role internal `student`) dengan **UMKM** dari seluruh Indonesia (**pemesan jasa**, role internal `umkm`), serta **Admin** (role internal `admin`) sebagai pengelola platform. |

> **Catatan Penting:** Seluruh temuan pada dokumen ini disusun berdasarkan **implementasi kode yang benar-benar ada** di repository saat audit dilakukan, bukan berdasarkan klaim dokumentasi lama.

---

## 1. Ringkasan Arsitektur & Teknologi Aktual

Berdasarkan [package.json](../../package.json), [next.config.ts](../../next.config.ts), dan struktur `src/`:

| Lapisan | Teknologi & Versi Terpasang | Keterangan Implementasi |
| --- | --- | --- |
| **Framework Frontend & API** | Next.js `16.5.3` (App Router), React `19.3.1`, TypeScript `5.9.3` | 47 rute halaman aplikasi + 19 rute server API (`src/app/api/**`) |
| **Styling & UI** | Tailwind CSS `4.3.5`, Lucide React `1.96.0`, Plus Jakarta Sans | Komponen UI reusable di `src/components/ui/`, layout di `src/components/layout/` |
| **Validasi Data** | Zod `4.6.7` | Validasi input client dan server di `src/lib/validators.ts` dan `src/lib/utils.ts` |
| **Autentikasi & Database** | Firebase `13.5.1` (Client SDK), Firebase Admin `13.10.0` (Server SDK) | Firebase Authentication (Email/Password + Google Sign-In + Verifikasi Email wajib non-admin) & Cloud Firestore (20 koleksi) |
| **Penyimpanan Berkas** | Vercel Blob `@vercel/blob` `3.0.1` + `storage.rules` (cadangan Firebase Storage) | Pemisahan tegas antara Public Blob (`kampuskarya-uploads`) dan Private Blob (`kampuskarya-private`) melalui endpoint server `/api/upload` dan `/api/files/[id]` |
| **Mode Lokal Terisolasi** | Adapter Mode DEMO (`src/data/demo/demo-backend.ts`) | Aktif otomatis bila konfigurasi Firebase tidak diisi atau `NEXT_PUBLIC_APP_MODE=demo`; menyimpan data fiktif di `localStorage` browser tanpa menyentuh database produksi |
| **Keamanan HTTP** | Security Headers pada `next.config.ts` | CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP` |

### Inventaris Komponen Kode Aktual
- **Halaman Publik (15 rute):** `/`, `/katalog`, `/layanan/[id]`, `/mahasiswa/[id]`, `/tentang`, `/cara-kerja`, `/faq`, `/login`, `/register`, `/lengkapi-profil`, `/verifikasi-email`, `/syarat-ketentuan`, `/privasi`, `/refund`, `/kontak` (+ `/dashboard` redirector, `not-found.tsx`, `error.tsx`, `global-error.tsx`).
- **Dashboard Pemesan Jasa / UMKM (10 rute):** `/dashboard/umkm`, `/profil`, `/jelajahi`, `/pesanan`, `/pesanan/baru`, `/pesanan/[id]`, `/pembayaran`, `/transaksi`, `/ulasan`, `/pengaturan`.
- **Dashboard Penyedia Jasa / Mahasiswa (11 rute):** `/dashboard/mahasiswa`, `/profil`, `/portofolio`, `/layanan`, `/pesanan`, `/pesanan/[id]`, `/pekerjaan`, `/upload`, `/riwayat`, `/ulasan`, `/pengaturan`.
- **Dashboard Admin (11 rute):** `/dashboard/admin`, `/pengguna`, `/verifikasi`, `/kategori`, `/layanan`, `/pesanan`, `/pembayaran`, `/komisi`, `/monitoring`, `/ulasan`, `/laporan`.
- **Server API Routes (19 endpoint):**
  - Alur Pesanan & Profil: `/api/orders`, `/api/orders/[id]/accept`, `/reject`, `/cancel`, `/payment-proof`, `/deliverables`, `/revisions`, `/complete`, `/review`, `/api/student/verification`.
  - Admin & Komisi: `/api/admin/payments/[id]/verify`, `/api/admin/students/[id]/verify`, `/api/admin/services/[id]/moderate`, `/api/admin/commission/report`, `/api/admin/commission/refund`, `/api/commission/rules`, `/api/commission/simulate`.
  - Berkas Aman: `/api/upload`, `/api/files/[id]`.
- **Koleksi Database (20 koleksi):** `users`, `student_profiles`, `umkm_profiles`, `categories`, `services`, `portfolios`, `orders`, `order_briefs`, `order_status_history`, `payment_simulations`, `deliverables`, `revisions`, `reviews`, `notifications`, `admin_logs`, `private_files` (server-only), `commission_rules`, `commission_rule_histories`, `commission_entries`, `commission_adjustments`.

---

## 2. Pemeriksaan Status Keamanan Unggahan & Aturan Akses

Audit terhadap temuan keamanan unggahan terdahulu menunjukkan bahwa **seluruh celah utama telah diperbaiki pada kode sumber saat ini**:

| Aspek Keamanan | Status di Kode Saat Ini | Lokasi Bukti Kode |
| --- | --- | --- |
| **Autentikasi server & status akun** | **Sudah Diperbaiki** — Token diverifikasi via Firebase Admin SDK (`verifyIdToken`), UID diambil dari token terverifikasi, `role`, `status == "active"`, dan `email_verified` (kecuali Admin) diperiksa di server. | `src/lib/server/auth.ts` |
| **Otorisasi kepemilikan pesanan pada upload/download** | **Sudah Diperbaiki** — Memeriksa `orders/{orderId}` (`umkmId`/`studentId`), status pesanan, dan kuota revisi di server sebelum menerima upload atau menyalurkan download. | `src/lib/server/storage-authz.ts`, `src/lib/server/upload-handlers.ts` |
| **Pemisahan Public vs Private Storage (fail-closed)** | **Sudah Diperbaiki** — Aset publik ke Public Blob (`student_avatar`, `umkm_logo`, `service_media`, `portfolio_media`), dokumen sensitif ke Private Blob (`student_ktm`, `order_brief_reference`, `order_payment_proof`, `order_deliverable`, `order_revision`) tanpa fallback publik; metadata disimpan di koleksi server-only `private_files`. | `src/lib/upload-policy.ts`, `src/lib/server/blob-storage.ts`, `src/app/api/files/[id]/route.ts` |
| **Validasi berkas biner (magic bytes & ukuran)** | **Sudah Diperbaiki** — Menolak file kosong, file > batas ukuran (2 MB / 4,5 MB), ekstensi/konten berbahaya (SVG, HTML, skrip aktif), spoofing MIME, serta path traversal. | `src/lib/server/file-validation.ts` |
| **Validasi URL lampiran & ID entitas** | **Sudah Diperbaiki** — Hanya mengizinkan `https://` serta path internal `/api/files/` dan `/demo/`; menolak `javascript:`, `data:`, `http://`, dan path traversal. | `src/lib/utils.ts`, `src/lib/validators.ts`, `src/components/ui/PrivateFileView.tsx` |
| **Firestore Security Rules (827 baris)** | **Sudah Diperkeras** — Menutup `create`/`update`/`delete` client pada 6 koleksi pesanan & `create` `notifications`/`reviews`, mengunci `private_files`, mewajibkan `email_verified` non-admin, mengunci `fullName`/`university` saat `pending`/`verified`, dan mewajibkan persetujuan legal (`termsAcceptedAt`, `termsVersion`, `privacyVersion`). | `firestore.rules` |
| **Firebase Storage Security Rules (213 baris)** | **Sudah Diperkeras** — Menggunakan `firestore.get()` untuk memeriksa peran & kepemilikan pesanan, menolak SVG, serta menerapkan *default deny*. | `storage.rules` |

---

## 3. Ringkasan 6 Poin Audit Kondisi Sistem

### 3.1 Fitur yang Sudah Tersedia (Berdasarkan Kode Aktual)
1. **Halaman Publik & Legal:** Beranda nasional, Katalog layanan (pencarian nama/kampus/keahlian, filter kategori, 38 provinsi, rentang harga, status verifikasi, pengurutan, pagination), Detail layanan & paket harga tetap (hingga 3 paket dengan batas revisi 0–5), Profil publik penyedia jasa & galeri portofolio, Tentang, Cara Kerja (termasuk penjelasan komisi), FAQ, Syarat & Ketentuan, Kebijakan Privasi (draf UU PDP), Kebijakan Refund, Kontak (`GRUP A MPSI`), Login (email & Google + reset sandi), Registrasi nasional (email & Google + kotak persetujuan legal), Lengkapi Profil, dan Verifikasi Email.
2. **Fitur Penyedia Jasa (`student`):** Dashboard ringkasan & estimasi/pendapatan bersih, edit profil perguruan tinggi & lokasi (dengan kunci identitas saat verifikasi `pending`/`verified`), pengajuan verifikasi KTM privat, CRUD portofolio, CRUD paket layanan (terkunci sampai status verifikasi `verified`) beserta simulasi komisi & pendapatan bersih, daftar pesanan masuk, terima/tolak pesanan (tolak wajib alasan), detail pesanan & brief 12 field, pekerjaan berlangsung, upload hasil pekerjaan berversi, penanganan permintaan revisi, riwayat pekerjaan & pendapatan, ulasan pelanggan, dan pengaturan akun.
3. **Fitur Pemesan Jasa (`umkm`):** Dashboard ringkasan, kelola profil usaha & lokasi, jelajahi katalog dari dashboard, buat pesanan dengan formulir brief kerja standar 12 field, daftar & detail pesanan dengan timeline 10 status, unggah bukti pembayaran DP simulasi (berlabel jelas SIMULASI), riwayat transaksi & ekspor CSV, permintaan revisi sesuai kuota paket (tidak tanpa batas), konfirmasi penyelesaian pekerjaan, pemberian rating & ulasan (maksimal 1 per pesanan selesai), dan pengaturan akun.
4. **Fitur Admin (`admin`):** Dashboard statistik platform, manajemen pengguna (filter peran, cari, aktifkan/tangguhkan akun non-admin), verifikasi profil & KTM mahasiswa (setujui/tolak dengan catatan), manajemen kategori layanan, moderasi layanan (aktifkan/nonaktifkan/tangguhkan), manajemen & pembatalan pesanan, verifikasi bukti pembayaran DP simulasi (setujui/tolak dengan catatan), pengaturan & laporan Komisi Transaksi (global/kategori/layanan, simulasi, ekspor CSV, catatan koreksi refund), monitoring pekerjaan aktif, moderasi ulasan (publikasikan/sembunyikan), serta laporan transaksi simulasi & log audit admin (`admin_logs`).

### 3.2 Fitur yang Dapat Diuji Secara Aman pada Tahap CP5
- **Di Lingkungan Lokal Mode DEMO (`NEXT_PUBLIC_APP_MODE=demo`) via Browser:** Seluruh alur publik, registrasi lokal, login/logout 3 peran, kelola profil, verifikasi mahasiswa oleh Admin, CRUD portofolio & layanan, buat pesanan + brief 12 field, terima/tolak pesanan, unggah bukti DP simulasi, verifikasi DP Admin, unggah hasil kerja, permintaan revisi & batas kuota, penyelesaian pesanan, ulasan, pembatasan akses antar peran (RBAC UI), serta pengaturan komisi Admin.
- **Di Lingkungan Firebase Emulator Suite (`demo-kampuskarya`):** Verifikasi keamanan server-side (19 API handler, Firebase Admin SDK `verifyIdToken`, `firestore.rules`, `storage.rules`, pemisahan dokumen privat, validasi file magic bytes & ukuran, komisi server-side, imutabilitas riwayat/notifikasi, dan pencegahan manipulasi role/orderId).
- **Via Automated Unit & Build Test:** TypeScript typecheck, 7 file unit/integration test (`tests/*.test.ts`), dan `next build`.

### 3.3 Fitur yang Belum Tersedia atau Belum Selesai (Lingkup di Luar MVP)
1. **Payment Gateway & Escrow Sungguhan:** Pembayaran DP masih berupa simulasi verifikasi bukti manual oleh Admin.
2. **Chat / Pesan Langsung Real-Time:** Komunikasi pesanan dilakukan melalui formulir brief, catatan status, catatan hasil kerja, dan catatan revisi (belum ada ruang obrolan real-time).
3. **Rate Limiter Terdistribusi:** `src/lib/server/rate-limit.ts` masih memakai memori lokal per instance serverless (belum menggunakan penyimpanan bersama seperti Upstash Redis).
4. **Penghapusan Akun & Ekspor Data Mandiri Otomatis:** Permintaan penghapusan/ekspor data sesuai UU PDP masih diproses manual melalui email kontak resmi (`Paling lambat 3×24 jam`).
5. **Backup Otomatis & Monitoring Error Produksi:** Backup Firestore saat ini dijalankan melalui skrip lokal (`scripts/backup-firestore.ts`); belum terhubung ke jadwal otomatis Cloud Scheduler / PITR maupun layanan error tracking seperti Sentry.
6. **Pengujian Lapangan Pengguna Asli (UAT) & Penilaian Ahli Terisi:** Belum ada hasil UAT calon pengguna maupun hasil penilaian dari evaluator ahli (formulir disiapkan kosong pada CP5 ini).

### 3.4 Risiko & Masalah yang Ditemukan Saat Audit
| ID Risiko | Kategori | Deskripsi | Dampak | Mitigasi / Tindak Lanjut |
| --- | --- | --- | --- | --- |
| **AUD-01** | Dokumentasi | Dokumentasi lama (`docs/MVP_FEATURES.md`, `docs/DATABASE_SCHEMA.md`, `docs/SECURITY_UPLOAD_AUDIT.md`, `docs/TEST_CASES_CP5.md`) tidak lagi sinkron dengan kondisi aktual repository (mis. jumlah halaman tertulis 40 padahal 47, koleksi tertulis 15 padahal 20, unit test tertulis 16 padahal 34). | Berpotensi membingungkan penilai CP5 atau pengembang berikutnya. | Disusun paket dokumentasi CP5 baru di `docs/CP5/` berbasis kode aktual dan merujuk dokumentasi lama secara akurat. |
| **AUD-02** | Dependensi | `npm audit` melaporkan 8 kerentanan *moderate* transitif pada paket `uuid <11.1.1` (melalui `firebase-admin@13.10.0`). | Risiko rendah pada lingkungan saat ini (tidak memakai `uuid` v3/v5/v6 dengan buffer eksternal), tetapi upgrade ke `firebase-admin@14.x` bersifat *breaking change* ESM di Vercel. | Catat pada log temuan; pantau rilis patch `firebase-admin` / `@google-cloud/firestore` yang kompatibel Next.js/Vercel. |
| **AUD-03** | Infrastruktur | Rate limit API bersifat in-memory per instance serverless; Firebase Storage produksi belum diaktifkan pada paket Spark (menggunakan Vercel Blob). | Pembatasan trafik tidak seragam lintas instance bila trafik meningkat; `storage.rules` hanya teruji di Emulator sampai Firebase Storage diaktifkan. | Rekomendasikan migrasi rate limit ke Upstash Redis sebelum rilis skala publik luas. |
| **AUD-04** | Istilah UI | Tab pendaftaran di `/register` saat ini berlabel `UMKM` dan `Mahasiswa` (bukan "Saya Membutuhkan Jasa" / "Saya Menawarkan Jasa"), sementara role internal tetap `umkm` dan `student`. | Tidak memengaruhi fungsionalitas atau hak akses; menjadi catatan opsional UX bila ingin memperjelas pilihan peran bagi pengguna baru. | Role internal dipertahankan mutlak; dicatat sebagai masukan UX opsional pasca-review ahli. |
| **AUD-05** | Pengujian Live | Pengujian unggah/unduh privat langsung terhadap URL live `kampuskarya-private` dan alur email verifikasi Gmail nyata belum diuji otomatis (untuk menjaga isolasi data produksi). | Memerlukan verifikasi manual terkontrol oleh pemilik proyek menggunakan akun uji terpisah. | Disediakan panduan pengujian manual pada `docs/CP5/04_HASIL_PENGUJIAN.md`. |

### 3.5 Pengujian yang Sudah Tersedia di Repository
- **Unit & Integration Tests (`tests/` — 7 file):**
  1. `tests/auth-policy.test.ts` — kebijakan verifikasi email, redirect pasca-login, proteksi open-redirect.
  2. `tests/commission.test.ts` — perhitungan komisi persentase/tetap, min/maks, prioritas aturan, refund, penolakan non-admin.
  3. `tests/order-status.test.ts` — state machine 10 status pesanan dan penolakan transisi ilegal.
  4. `tests/release-hardening.test.ts` — validasi URL lampiran (anti-XSS/downgrade) dan validasi ID entitas.
  5. `tests/upload-security.test.ts` — validasi magic bytes, ukuran, MIME, fail-closed storage, otorisasi `SEC-01`–`SEC-14`.
  6. `tests/validators.test.ts` — validasi form registrasi, profil, brief 12 field, pembayaran simulasi, ulasan.
  7. `tests/workflow.test.ts` — alur bisnis end-to-end berbasis repository memori (buat layanan hingga ulasan).
- **Firebase Emulator Security & Rules Tests (`scripts/` — 3 file):**
  1. `scripts/test-rules-hardening-emulator.ts` — pembuktian penolakan serangan Firestore Rules & alur normal API server.
  2. `scripts/test-commission-emulator.ts` — verifikasi komisi server-side pada Firestore Emulator.
  3. `scripts/test-upload-security-emulator.ts` — verifikasi `SEC-01`–`SEC-14` pada Auth, Firestore, dan Storage Emulators.

### 3.6 Pengujian yang Masih Perlu Dijalankan & Dilengkapi untuk CP5
1. Menjalankan ulang seluruh automated test (`typecheck`, `npm test`, 3 skrip Firebase Emulator, `npm run build`) dan merekam bukti keluaran terbaru.
2. Menyusun skenario Black-Box Testing lengkap berbasis fitur aktual mencakup 4 modul (Penyedia Jasa, Pemesan Jasa, Admin, Validasi & Keamanan) lengkap dengan tabel CSV siap edit.
3. Menjalankan simulasi pengujian fungsional end-to-end menggunakan browser nyata pada aplikasi lokal terisolasi (`NEXT_PUBLIC_APP_MODE=demo`) dan mengambil screenshot bukti asli dari aplikasi yang berjalan.
4. Menyiapkan formulir kosong Expert Review (tanpa data fiktif) untuk diisi oleh evaluator ahli sungguhan, serta panduan pengujian manual untuk aspek yang tidak dapat diuji di mode lokal (Google OAuth live, SMTP verifikasi email live, dan streaming Private Blob live).
