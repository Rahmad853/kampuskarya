# KampusKarya — Digital Service Marketplace untuk Mahasiswa dan UMKM (MVP)

**KampusKarya** adalah aplikasi web marketplace jasa digital yang mempertemukan mahasiswa berbakat (dengan fokus pengenalan awal di lingkungan **UIN Alauddin Makassar** serta terbuka bagi seluruh Indonesia) dengan pelaku **UMKM** melalui paket harga tetap, portofolio terverifikasi, formulir brief standar, pemantauan progres pekerjaan, dan simulasi pembayaran DP.

> **Catatan MVP & Mode Demo**
> - Apabila konfigurasi Firebase belum diisi di `.env.local`, aplikasi berjalan otomatis dalam **MODE DEMO LOKAL** menggunakan data contoh fiktif yang tersimpan di `localStorage` browser dan diberi label **DEMO** secara eksplisit.
> - Fitur pembayaran DP pada versi MVP ini bersifat **SIMULASI** untuk pengujian alur kerja. Sistem **tidak** terhubung ke payment gateway, **tidak** memproses uang sungguhan, dan **bukan** layanan escrow sungguhan.

---

## Fitur Utama MVP

1. **Katalog Portofolio Mahasiswa Terverifikasi & Paket Harga Tetap**
   - Katalog layanan dengan pencarian, filter kategori, filter rentang harga (contoh rentang awal Rp35.000–Rp150.000), filter mahasiswa terverifikasi, pengurutan, dan pagination.
   - Kartu layanan menampilkan thumbnail, nama mahasiswa, status verifikasi, kategori, harga mulai, estimasi pengerjaan, batas revisi, dan rating nyata (atau status *"Belum memiliki ulasan"* jika belum ada ulasan — tanpa rating palsu).
   - Halaman detail layanan dengan pilihan paket harga tetap (Dasar/Standar/Lengkap) serta halaman profil publik mahasiswa lengkap dengan galeri portofolio.
2. **Formulir Brief Kerja Standar & Batas Revisi Terstruktur**
   - Formulir brief 12 field standar (nama pekerjaan, jenis layanan, deskripsi, tujuan, referensi gambar & tautan, ukuran/format hasil, teks wajib, warna/konsep, tenggat, paket layanan, batas revisi, dan catatan tambahan).
   - Batas revisi mengikuti paket yang dipilih (0–5 kali, tidak ada revisi tanpa batas) dan ditegakkan pada antarmuka, service layer, serta Firestore Security Rules.
   - Alur 10 status pesanan terstruktur dengan riwayat perubahan status lengkap (waktu, pelaku, status lama → baru, catatan).
3. **Simulasi Pembayaran DP & Ulasan Hasil Pekerjaan**
   - Alur lengkap 11 langkah: UMKM pesan → Mahasiswa terima → Sistem tampilkan nominal DP simulasi → UMKM unggah bukti simulasi → Admin verifikasi (setujui/tolak dengan catatan & log audit) → Mahasiswa kerjakan & unggah hasil berversi → UMKM minta revisi (sesuai kuota) atau konfirmasi selesai → UMKM kirim rating & ulasan.

---

## Teknologi

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Plus Jakarta Sans
- **Validasi:** Zod v4
- **Backend & Database:** Firebase Authentication, Cloud Firestore, Firebase Storage (plus adapter **Mode DEMO Lokal** yang terpisah)
- **Pengujian Otomatis:** Node Test Runner (`tsx --test`)

---

## Struktur Proyek

```text
├── public/demo/                  # Aset gambar contoh & dokumen simulasi DEMO
├── src/
│   ├── app/
│   │   ├── (public)/             # 9 halaman publik (Landing, Katalog, Detail, Profil Mahasiswa, Tentang, Cara Kerja, FAQ, Login, Register)
│   │   ├── dashboard/
│   │   │   ├── umkm/             # 10 halaman Dashboard UMKM
│   │   │   ├── mahasiswa/        # 11 halaman Dashboard Mahasiswa
│   │   │   └── admin/            # 10 halaman Dashboard Admin
│   ├── components/
│   │   ├── auth/                 # RoleGuard (kontrol akses berbasis peran)
│   │   ├── features/             # CatalogBrowser, OrderDetailShared, AccountSettingsView
│   │   ├── layout/               # PublicNavbar, PublicFooter, DashboardShell
│   │   └── ui/                   # Komponen UI reusable (Button, FormControls, Modal, Table, Toast, FileUpload, dll.)
│   ├── context/                  # AuthContext
│   ├── data/
│   │   ├── demo/                 # demo-backend.ts & seed.ts (Mode DEMO lokal)
│   │   ├── firebase/             # firebase-backend.ts (Auth, Firestore, Storage)
│   │   ├── runtime.ts            # Registry repository (mendukung unit/integration test)
│   │   └── index.ts              # Pemilihan backend aktif (demo vs firebase)
│   ├── lib/                      # collections, constants, env, order-status, utils, validators
│   ├── services/                 # auth, catalog, profile, provider, order, admin, notification
│   └── types/                    # Definisi tipe TypeScript seluruh 15 koleksi
├── scripts/seed-firebase.ts      # Script bootstrap akun Admin & kategori awal ke Firebase
├── tests/                        # Automated tests (state machine, validator, E2E workflow)
├── docs/                         # Dokumentasi Firebase, Database Schema, Fitur MVP, Test Case CP5
├── firestore.rules               # Cloud Firestore Security Rules
├── storage.rules                 # Firebase Storage Rules
├── firestore.indexes.json        # Konfigurasi index Firestore
├── firebase.json                 # Konfigurasi deploy Firebase
└── .env.example                  # Template variabel environment
```

---

## Instalasi & Menjalankan Aplikasi

### Prasyarat
- Node.js 20+ dan npm 10+

### 1. Instalasi Dependensi
```bash
npm install
```

### 2. Menjalankan dalam Mode DEMO Lokal (Tanpa Konfigurasi Firebase)
Langsung jalankan perintah berikut:
```bash
npm run dev
```
Buka `http://localhost:3001` di browser. Aplikasi otomatis berjalan dalam **MODE DEMO LOKAL** dengan 6 layanan contoh, 3 mahasiswa contoh, 3 UMKM contoh, 1 admin contoh, dan 6 pesanan contoh pada berbagai status.

**Akun Demo Cepat** (kata sandi semua akun demo: `demo1234`, juga tersedia tombol login sekali klik di halaman `/login`):
- **UMKM:** `kopisamata@demo.kampuskarya.id`, `ayambakar@demo.kampuskarya.id`, `hijabnirmala@demo.kampuskarya.id`
- **Mahasiswa:** `rafi@demo.kampuskarya.id`, `nadia@demo.kampuskarya.id`, `fajar@demo.kampuskarya.id`
- **Admin:** `admin@demo.kampuskarya.id`

### 3. Menjalankan dengan Firebase (Auth, Firestore, Storage)
Salin `.env.example` menjadi `.env.local` dan lengkapi konfigurasi Firebase Anda. Ikuti panduan lengkap di [docs/FIREBASE_SETUP.md](./docs/FIREBASE_SETUP.md).

---

## Perintah yang Tersedia

| Perintah | Keterangan |
| --- | --- |
| `npm install` | Memasang seluruh dependensi proyek |
| `npm run dev` | Menjalankan server pengembangan lokal (`http://localhost:3001`) |
| `npm run build` | Membuat production build Next.js |
| `npm run start` | Menjalankan hasil production build |
| `npm run typecheck` | Memeriksa tipe TypeScript (`tsc --noEmit`) |
| `npm test` | Menjalankan pengujian otomatis state machine, validasi, dan alur pesanan |
| `npm run seed:firebase` | Bootstrap akun admin pertama & kategori awal ke Firebase |

---

## Dokumentasi Lengkap

- [Panduan Konfigurasi Firebase](./docs/FIREBASE_SETUP.md)
- [Skema Database & Alur Status Pesanan](./docs/DATABASE_SCHEMA.md)
- [Dokumentasi Fitur MVP & Hak Akses](./docs/MVP_FEATURES.md)
- [Dokumentasi Test Case (CP5)](./docs/TEST_CASES_CP5.md)
