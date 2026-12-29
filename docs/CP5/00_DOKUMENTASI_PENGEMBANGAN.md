# 00 — Dokumentasi Pengembangan Sistem (MVP) — KampusKarya

| Atribut | Keterangan |
| --- | --- |
| **Nama Proyek** | KampusKarya — Digital Service Marketplace Mahasiswa & UMKM |
| **Mata Kuliah** | Manajemen Proyek Sistem Informasi (MPSI) — *Project Venture Challenge* |
| **Kelompok / Pengelola** | Kelompok MPSI Grup A, Jurusan Sistem Informasi, FST UIN Alauddin Makassar |
| **Pemilik Proyek (Dosen Pengampu)** | Reza Maulana, S.Kom., M.T. |
| **URL Aplikasi Live** | `https://kampuskarya.vercel.app/` |
| **Repositori Kode** | `https://github.com/Rahmad853/kampuskarya` (cabang `main`) |
| **Tanggal Pembaruan** | 30 Desember 2026 |

---

## 1. Tim Pengembang & Pembagian Peran

Mengacu pada `TUGA-02` (`No. 001/ST-MPSI/FST-UINAM/XII/2026`) dan `PLAN-02`:

| No | Nama | NIM | Peran Proyek | Kontribusi Pengembangan CP 5 |
| :---: | --- | :---: | --- | --- |
| 1 | Abd. Rahmad | 60900125005 | Project Manager | Pengendalian scope/CRF, koordinasi rilis produksi Vercel & Firebase, manajemen risiko & laporan |
| 2 | Rahmat Ubaidillah | 60900125020 | System Analyst | Spesifikasi kebutuhan 20 koleksi Firestore, alur 10 status pesanan, spesifikasi komisi & analisis bisnis |
| 3 | Sabda Makkatutu | 60900125019 | UI/UX Designer & User Researcher | Rancangan antarmuka responsif, perbaikan copywriting/UX, penyusunan instrumen UAT & validasi harga A2 |
| 4 | Rahmat Nur | 60900123007 | Developer | Implementasi Next.js 16, Firebase Auth/Firestore, Vercel Blob, 19 Server API, Security Rules & hardening |
| 5 | Muh. Nur Fadillah | 60900125017 | Quality Assurance & Administrator | Pengujian unit/emulator/E2E live, log temuan & retesting, notulensi MOM, pengarsipan dokumen CP 5 |

---

## 2. Evolusi Lingkup dari Rencana Awal (`PLAN-06`) ke Implementasi Aktual

Sesuai mekanisme pengendalian perubahan (`CTRL-04` / `CTRL-05`), perkembangan sistem dari rencana CP 4 ke rilis CP 5 terdokumentasi sebagai berikut:

| Aspek | Rencana Awal (`PLAN-06` / CP 4) | Implementasi Aktual (`main` `97eddbe`) | Alasan & Referensi Perubahan |
| --- | --- | --- | --- |
| **Cakupan Pengguna** | UMKM kuliner kantin UIN Alauddin Makassar (Samata) & mahasiswa UINAM | Skala nasional (38 provinsi, lintas perguruan tinggi Indonesia), dengan pilot/UAT perdana tetap difokuskan pada klaster UINAM Samata | Fleksibilitas pertumbuhan pasca-MVP tanpa perubahan struktur database (`CRF-002`) |
| **Verifikasi Mahasiswa** | Verifikasi akun berbasis NIM | Verifikasi KTM privat (disimpan di Private Storage, **tanpa menyimpan/menampilkan NIM** di profil publik) + penguncian identitas (`fullName`, `university`) saat `pending`/`verified` | Kepatuhan prinsip minimisasi data UU PDP (UU No. 27/2022) & perlindungan privasi mahasiswa (`CRF-002`) |
| **Autentikasi** | Firebase Authentication dasar | Email/Password (wajib verifikasi email untuk non-admin) + **Google Sign-In** dengan alur lengkapi profil | Mempermudah onboarding pengguna UMKM & mahasiswa secara aman (`CRF-002`) |
| **Penyimpanan Berkas** | Firebase Storage | **Vercel Blob terpisah** (`kampuskarya-uploads` publik & `kampuskarya-private` privat via `/api/upload` dan `/api/files/[id]`) + `storage.rules` cadangan | Pemisahan *fail-closed* berkas sensitif (KTM, bukti DP, hasil kerja) di paket gratis (`CRF-002`) |
| **Monetisasi** | Belum ada mesin komisi | **Mesin Komisi Transaksi (*Success-Based Fee*)** fleksibel (global/kategori/layanan, default 0% nonaktif), hanya dipotong saat pesanan selesai | Memastikan kesiapan model bisnis tanpa membebani biaya admin/pajak ke UMKM (`CRF-002`) |
| **Label Pembayaran DP & Alur Transaksi** | Pembayaran bertahap terverifikasi admin | Diperbaiki pada `97eddbe` menjadi **"Pembayaran DP Bertahap (Verifikasi Manual Admin)"**, lalu ditingkatkan pada `f9dd743` pasca-UAT dengan **9 pil filter cepat 1-ketuk** di `/katalog`, komponen **Alur Transaksi Aman (4 Langkah)**, serta **Progress Stepper 5 Tahap** di detail pesanan | Perbaikan hasil audit UX (`FIX-01`) & respons langsung kritik responden UMKM UAT (`UAT-FB-01` & `UAT-FB-02`) |

---

## 3. Arsitektur & Teknologi Sistem

| Lapisan | Teknologi & Versi | Fungsi Utama |
| --- | --- | --- |
| **Framework & Runtime** | Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript `5.9.3` | SSR/CSR, 47 rute halaman & metadata, 19 Serverless Route Handlers (`src/app/api/**`) |
| **Antarmuka (UI/UX)** | Tailwind CSS `4.3.5`, Lucide React `1.96.0`, Plus Jakarta Sans | Desain responsif desktop/tablet/mobile (`375x812`), komponen aksesibel WCAG AA |
| **Validasi Data** | Zod `4.6.7` | Validasi skema ketat di client & server (`src/lib/validators.ts`) |
| **Autentikasi & Basis Data** | Firebase `13.5.1` (Client SDK), Firebase Admin `13.10.0` (Server SDK) | Firebase Auth + Cloud Firestore (`kampuskarya-mvp-853`, 20 koleksi) |
| **Penyimpanan Berkas** | Vercel Blob `@vercel/blob` `3.0.1` + `storage.rules` | Pemisahan Public Blob (avatar, logo, media layanan/portofolio) & Private Blob (KTM, brief, bukti DP, hasil kerja, revisi) |
| **Hosting & CI/CD** | Vercel Production + GitHub (`Rahmad853/kampuskarya`) | Deployment otomatis pada setiap push ke cabang `main` |
| **Pengujian Otomatis** | Node Test Runner (`tsx --test`) + Firebase Emulator Suite (JDK 25) | 34 unit/integration test (`tests/*.test.ts`) + 3 suite security/rules emulator (`scripts/test-*-emulator.ts`) |

---

## 4. Struktur Modul & Fitur Terimplementasi

### 4.1 Halaman Publik & Legal (15 Rute + Metadata)
- `/` (Beranda), `/katalog` (filter kategori, 38 provinsi, harga, verifikasi, urutan, pencarian), `/layanan/[id]` (paket harga tetap & batas revisi), `/mahasiswa/[id]` (profil & portofolio publik tanpa data sensitif).
- `/cara-kerja`, `/tentang`, `/faq`, `/kontak`, `/syarat-ketentuan`, `/privasi` (draf UU PDP), `/refund`.
- `/login`, `/register` (2 peran + Google Sign-In + persetujuan legal wajib), `/lengkapi-profil`, `/verifikasi-email`.
- SEO & keandalan: `/robots.txt`, `/sitemap.xml`, `/icon.svg`, `error.tsx`, `global-error.tsx`, `not-found.tsx`.

### 4.2 Dashboard Pemesan Jasa / UMKM (10 Rute)
- `/dashboard/umkm`, `/profil`, `/jelajahi`, `/pesanan`, `/pesanan/baru` (formulir brief standar 12 field), `/pesanan/[id]` (unggah bukti DP privat, tinjau hasil kerja, minta revisi terbatas, konfirmasi selesai, rating & ulasan), `/pembayaran`, `/transaksi` (ekspor CSV), `/ulasan`, `/pengaturan`.

### 4.3 Dashboard Penyedia Jasa / Mahasiswa (11 Rute)
- `/dashboard/mahasiswa` (ringkasan pesanan & pendapatan bersih), `/profil` (pengajuan verifikasi KTM privat + kunci identitas saat `pending`/`verified`), `/portofolio` (CRUD), `/layanan` (gerbang wajib terverifikasi, 1–3 paket harga tetap, batas revisi 0–5, pratinjau komisi & pendapatan bersih), `/pesanan`, `/pesanan/[id]` (terima/tolak wajib alasan, rincian komisi), `/pekerjaan`, `/upload` (hasil kerja berversi), `/riwayat`, `/ulasan`, `/pengaturan`.

### 4.4 Dashboard Admin (11 Rute)
- `/dashboard/admin` (statistik platform & komisi), `/pengguna` (filter & aktif/tangguhkan), `/verifikasi` (pemeriksaan KTM privat), `/kategori`, `/layanan` (moderasi), `/pesanan` (monitoring & pembatalan), `/pembayaran` (verifikasi bukti DP), `/komisi` (aturan global/kategori/layanan, simulasi, laporan CSV, catatan koreksi refund), `/monitoring`, `/ulasan` (moderasi), `/laporan` (rekap transaksi & `admin_logs`).

### 4.5 Server API Routes (19 Endpoint Terproteksi)
Seluruh mutasi kritis pesanan, komisi, verifikasi, dan unggah/unduh berkas dijalankan melalui Server API dengan verifikasi Firebase ID Token di server:
- Pesanan & Profil: `POST /api/orders`, `/accept`, `/reject`, `/cancel`, `/payment-proof`, `/deliverables`, `/revisions`, `/complete`, `/review`, `/api/student/verification`.
- Admin & Komisi: `/api/admin/payments/[id]/verify`, `/api/admin/students/[id]/verify`, `/api/admin/services/[id]/moderate`, `/api/admin/commission/report`, `/api/admin/commission/refund`, `/api/commission/rules`, `/api/commission/simulate`.
- Berkas Aman: `POST /api/upload`, `GET /api/files/[id]`.

---

## 5. Basis Data (20 Koleksi Firestore) & Alur Status Pesanan

1. **Identitas & Katalog (6):** `users`, `student_profiles`, `umkm_profiles`, `categories`, `services`, `portfolios`.
2. **Transaksi & Kolaborasi Pesanan (7):** `orders`, `order_briefs` (*immutable*), `order_status_history` (*immutable*), `payment_simulations`, `deliverables` (*immutable*), `revisions`, `reviews` (maks. 1/pesanan selesai).
3. **Operasional & Keamanan (3):** `notifications`, `admin_logs` (*immutable*), `private_files` (*server-only*).
4. **Komisi Transaksi (4):** `commission_rules`, `commission_rule_histories`, `commission_entries`, `commission_adjustments`.

**State Machine 10 Status Pesanan (`src/lib/order-status.ts`):**
`pending_acceptance` → `accepted` → `waiting_dp_proof` → `payment_verification` → `in_progress` → `submitted_for_review` ↔ `revision_requested` (terbatas kuota paket `0–5`) → `completed` *(terminal)*. Cabang terminal lain: `rejected` (oleh mahasiswa wajib alasan) dan `cancelled` (oleh UMKM sebelum verifikasi DP atau oleh Admin).

---

## 6. Lapisan Keamanan yang Diterapkan

1. **Firestore Security Rules (827 baris):** Menolak tulis langsung dari client ke koleksi transaksi (`orders`, `order_briefs`, `order_status_history`, `payment_simulations`, `deliverables`, `revisions`, `reviews`, `notifications`, `private_files`, `commission_*`), mewajibkan `email_verified` non-admin, mewajibkan persetujuan legal saat registrasi, mengunci `fullName`/`university` mahasiswa `pending`/`verified`, dan melarang field `nim`.
2. **Validasi Berkas & Storage Privat:** Pemeriksaan *magic bytes* (menolak SVG/HTML/spoofing MIME), batas ukuran (2 MB avatar / 4,5 MB dokumen), penyimpanan privat *fail-closed* tanpa fallback publik, serta otorisasi kepemilikan pesanan pada `/api/upload` dan `/api/files/[id]`.
3. **Keamanan Web & API:** HTTP Security Headers (`CSP`, `HSTS`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `COOP`), proteksi *open redirect*, validasi URL lampiran anti-XSS, validasi ID entitas anti-traversal, serta rate limiting endpoint.

---

## 7. Ringkasan Riwayat Pengembangan (Git Changelog)

| Tanggal | Commit | Tonggak Pengembangan |
| :---: | :---: | --- |
| 25 Des 2026 | `1a42429` | Inisialisasi MVP marketplace KampusKarya (3 peran, katalog, brief 12 field, state machine, Mode DEMO) |
| 26 Des 2026 | `5002cc3` – `b68e6c5` | Integrasi Firebase produksi & Vercel Blob, penghapusan NIM publik, gerbang verifikasi mahasiswa, ekspansi nasional 38 provinsi |
| 26 Des 2026 | `f73f3d3` – `88eee9e` | Hardening keamanan upload/private blob, kompatibilitas Vercel serverless, XSS/rate-limit/headers, aksesibilitas WCAG AA, SEO (`robots.txt`/`sitemap.xml`) |
| 26 Des 2026 | `f047807` – `d7924f4` | Mesin komisi transaksi berbasis keberhasilan (API, rules, migrasi, UI Admin & Mahasiswa, unit + emulator tests) |
| 26 Des 2026 | `c2af4b0` – `9ac6c2e` | Google Sign-In + verifikasi email wajib, hardening Firestore Rules & server workflow APIs, halaman legal UU PDP, skrip backup & cleanup |
| 27 Des 2026 | `97eddbe` | Perbaikan UX hasil audit CP 5 (Iterasi #1): penyelarasan label pembayaran DP bertahap (verifikasi manual Admin) di 24 file & isolasi tombol contoh bukti khusus Mode DEMO |
| 29 Des 2026 | `f9dd743` | Perbaikan Pasca-UAT Gelombang 1 (Iterasi #2): redesign Hero Beranda & `ServiceCard`, penambahan banner navy + 9 pil filter kategori 1-ketuk di `/katalog`, serta pembuatan komponen `TransactionGuide.tsx` (Panduan Transaksi 4 Langkah & Order Progress Stepper 5 Tahap) |
