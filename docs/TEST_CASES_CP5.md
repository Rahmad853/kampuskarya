# Dokumentasi Test Case & Quality Assurance (CP5) — KampusKarya MVP

> **Pemisahan Pengujian Teknis Developer vs User Acceptance Testing (UAT)**
> - **Bagian A** di bawah ini adalah hasil **Pengujian Teknis Developer** (automated unit/integration tests via `npm test`, `npm run typecheck`, `npm run build`, serta verifikasi end-to-end langsung di browser pada Mode DEMO Lokal).
> - **Bagian B** adalah **Template UAT untuk Calon Pengguna (UMKM & Mahasiswa)** yang sengaja dibiarkan kosong (*Belum Dilaksanakan*) karena pengujian lapangan bersama UMKM dan mahasiswa sungguhan belum dijalankan dan **tidak boleh dikarang**.

---

## Bagian A — Hasil Pengujian Teknis Developer

**Lingkungan Uji:** Windows, Node.js v24.15.0, Next.js 16.5.3, React 19.3.1, Mode DEMO Lokal (`http://localhost:3000`).

| Test ID | Fitur | Skenario | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
| --- | --- | --- | --- | --- | --- | :---: |
| TC-01 | Registrasi & Validasi Peran | Penolakan registrasi peran `admin` dan kata sandi lemah | Jalankan `validate(registerSchema, ...)` dengan `role: "admin"` dan `password: "123"` (`tests/validators.test.ts`). | Registrasi peran `admin` dan kata sandi < 8 karakter ditolak; peran `umkm`/`student` valid diterima. | Sesuai harapan (`npm test` lulus). | **PASS** |
| TC-02 | Login & Sesi Demo | Login UMKM, Mahasiswa, dan Admin pada `/login` | Buka `/login`, klik tombol login akun demo UMKM, Mahasiswa, dan Admin secara bergantian. | Redirect ke dashboard sesuai peran (`/dashboard/umkm`, `/dashboard/mahasiswa`, `/dashboard/admin`). | Redirect berjalan lancar untuk ketiga peran; logout kembali ke `/login`. | **PASS** |
| TC-03 | Role-Based Access Control (RBAC) | UMKM mencoba membuka `/dashboard/admin` | Login sebagai UMKM (`kopisamata@demo.kampuskarya.id`), lalu buka URL `/dashboard/admin`. | Akses ditolak oleh `RoleGuard` dengan pesan "Akses Ditolak" dan tombol kembali ke Dashboard UMKM. | Layar "Akses Ditolak" tampil; data admin tidak dapat diakses. | **PASS** |
| TC-04 | Isolasi Data Pesanan | Non-peserta mencoba membaca detail pesanan | Panggil `getOrderDetail(umkm2, orderIdMilikUmkm1)` (`tests/workflow.test.ts`). | Melempar `AuthorizationError` ("Akses ditolak"). | Ditolak dengan error `Akses ditolak`. | **PASS** |
| TC-05 | Katalog Layanan & Filter | Pencarian, filter kategori, dan reset filter di `/katalog` | Buka `/katalog`, cari `"Menu"`, filter `"Branding"`, lalu klik `Reset Filter`. | Hasil tersaring akurat dan kembali ke 6 layanan setelah reset. | Pencarian `"Menu"` tampil 1 layanan; `"Branding"` tampil 1 layanan; reset mengembalikan 6 layanan. | **PASS** |
| TC-06 | Integritas Rating (Tanpa Rating Palsu) | Layanan tanpa ulasan tidak menampilkan bintang palsu | Buka `/layanan/svc-2` (layanan tanpa ulasan selesai). | Menampilkan teks `"Belum memiliki ulasan"`, bukan rating fiktif. | Tampil `"Belum memiliki ulasan"` dan 3 paket harga tetap. | **PASS** |
| TC-07 | Profil Publik Mahasiswa & Portofolio | Melihat profil, verifikasi, dan galeri karya | Buka `/mahasiswa/demo-student-1`. | Menampilkan lencana `Terverifikasi`, galeri portofolio, layanan, dan ulasan nyata. | Seluruh elemen dan gambar termuat normal (HTTP 200/304). | **PASS** |
| TC-08 | Formulir Brief Kerja Standar (12 Field) | Validasi 12 field wajib dan penolakan tenggat masa lalu | Uji `orderBriefSchema` (`tests/validators.test.ts`) dan buka `/dashboard/umkm/pesanan/baru`. | Semua 12 field tampil & tervalidasi; tanggal masa lalu ditolak. | 12 field tampil lengkap di UI; tanggal masa lalu ditolak validator. | **PASS** |
| TC-09 | Penerimaan Pesanan oleh Mahasiswa | Mahasiswa menerima pesanan `pending_acceptance` | Login sebagai `rafi@demo.kampuskarya.id`, buka `/dashboard/mahasiswa/pesanan`, terima `KK-202612-DM001`. | Status berpindah `pending_acceptance` -> `accepted` -> `waiting_dp_proof` (tercatat di riwayat). | Status berubah menjadi `"Menunggu Bukti DP"` dengan notifikasi sukses. | **PASS** |
| TC-10 | Simulasi Pembayaran DP (UMKM) | UMKM mengunggah bukti pembayaran simulasi | Login sebagai `kopisamata@demo.kampuskarya.id`, buka `/dashboard/umkm/pesanan/ord-2`, unggah bukti simulasi. | Tampil peringatan eksplisit SIMULASI MVP; status berubah ke `"Verifikasi Pembayaran"`. | Banner SIMULASI tampil jelas; unggah bukti mengubah status ke `"Verifikasi Pembayaran"`. | **PASS** |
| TC-11 | Verifikasi Pembayaran Simulasi (Admin) | Admin menyetujui & menolak bukti DP simulasi | Login sebagai Admin, setujui `KK-202612-DM003` di `/dashboard/admin/pembayaran`; uji tolak & unggah ulang di `tests/workflow.test.ts`. | Disetujui -> `in_progress`; ditolak -> kembali ke `waiting_dp_proof`; tercatat di `admin_logs`. | Berhasil disetujui di UI dan tercatat di tab `Log Aktivitas Admin`; skenario tolak-ulang lulus di `npm test`. | **PASS** |
| TC-12 | Verifikasi Mahasiswa (Admin) | Admin menyetujui pengajuan verifikasi mahasiswa | Login sebagai Admin, buka `/dashboard/admin/verifikasi`, setujui `Fajar Hidayat (DEMO)`. | Status menjadi `verified`, tercatat di `admin_logs`, lencana tampil di katalog. | Berhasil diverifikasi, lencana tampil, dan log tercatat. | **PASS** |
| TC-13 | Upload Hasil Pekerjaan & Batas Revisi Terstruktur | Mahasiswa unggah deliverable; UMKM minta revisi hingga batas paket | Jalankan skenario E2E `tests/workflow.test.ts` (paket batas revisi 1x: minta revisi #1 berhasil, coba revisi #2 ditolak). | Deliverable v1 & v2 tersimpan; revisi #2 ditolak karena melebihi batas paket. | Revisi #1 diterima & diselesaikan v2; revisi #2 ditolak dengan pesan `"Batas revisi paket"`. | **PASS** |
| TC-14 | Penyelesaian Pesanan & Ulasan | Konfirmasi selesai dan kirim ulasan (blokir duplikat) | Jalankan `completeOrder` lalu `submitReview` 2 kali (`tests/workflow.test.ts`). | Status menjadi `completed`, ulasan pertama berhasil, ulasan kedua ditolak. | Lulus sesuai harapan. | **PASS** |
| TC-15 | State Machine Status Pesanan | Validasi seluruh transisi dan penolakan status terminal | Jalankan `tests/order-status.test.ts`. | Aktor ilegal dan perubahan dari status terminal (`completed`/`rejected`/`cancelled`) ditolak. | 3/3 test suite state machine lulus. | **PASS** |
| TC-16 | Responsivitas & Production Build | Cek tampilan mobile `375x812`, `typecheck`, dan `next build` | Cek viewport mobile di browser, jalankan `npm run typecheck` dan `npm run build`. | Tidak ada overflow horizontal, 0 error JS, 0 error TypeScript, seluruh rute berhasil di-build. | Layout mobile bersih, 0 error JS, `typecheck` & `build` 41 rute exit code 0. | **PASS** |

---

## Bagian B — Template User Acceptance Testing (UAT) Calon Pengguna

> **Status:** *Belum dilaksanakan.* Tabel di bawah disiapkan untuk dokumentasi pengujian lapangan bersama calon pengguna UMKM dan Mahasiswa UIN Alauddin Makassar / Indonesia.

| UAT ID | Peran Penguji | Skenario Pengujian Lapangan | Hasil yang Diharapkan | Hasil Aktual | Status |
| --- | --- | --- | --- | --- | :---: |
| UAT-01 | UMKM | Mendaftar akun baru, mencari jasa di katalog, dan mengirim brief pesanan | UMKM dapat memahami paket harga tetap dan mengisi brief tanpa kebingungan | *(Diisi setelah pengujian pengguna)* | *Pending* |
| UAT-02 | UMKM | Mengunggah bukti DP simulasi, meminta revisi, dan memberi ulasan | UMKM memahami bahwa DP bersifat simulasi dan batas revisi sesuai paket | *(Diisi setelah pengujian pengguna)* | *Pending* |
| UAT-03 | Mahasiswa | Melengkapi profil, mengajukan verifikasi KTM, membuat paket layanan, dan mengunggah hasil | Mahasiswa dapat mengelola layanan, melihat brief, dan mengirim hasil kerja dengan lancar | *(Diisi setelah pengujian pengguna)* | *Pending* |
