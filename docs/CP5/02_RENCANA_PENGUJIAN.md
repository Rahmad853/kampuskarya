# 02 — Rencana Pengujian Sistem (Test Plan) — Checkpoint 5

| Atribut | Rincian |
| --- | --- |
| **Proyek** | KampusKarya (MVP Marketplace Jasa Digital Mahasiswa & UMKM) |
| **Tahap** | Checkpoint 5 (CP5) — Pengujian Fungsional, Evaluasi Ahli, & Retesting |
| **Tanggal Penyusunan** | 27 Desember 2026 |
| **Penyusun** | Tim Pengembang / QA KampusKarya |

---

## 1. Tujuan Pengujian

Pengujian pada Checkpoint 5 bertujuan untuk:
1. Memverifikasi bahwa seluruh fitur utama MVP KampusKarya berjalan sesuai spesifikasi alur kerja pada tiga peran internal: **Penyedia Jasa (`student`)**, **Pemesan Jasa (`umkm`)**, dan **Admin (`admin`)**.
2. Memastikan aturan validasi formulir, state machine 10 status pesanan, batas revisi terstruktur, perhitungan komisi transaksi, serta keamanan autentikasi, otorisasi, dan unggah/unduh berkas bekerja sebagaimana mestinya.
3. Mendokumentasikan temuan bug atau kendala secara objektif, menerapkan perbaikan minimal yang aman, lalu melakukan pengujian ulang (**Retesting**).
4. Menyediakan instrumen **Expert Review** yang siap digunakan oleh evaluator ahli secara terpisah dari pengujian teknis developer.

> **Penegasan Metodologi:** Pengujian menggunakan data dummy pada dokumen ini adalah **simulasi pengujian fungsional (Black-Box Testing)** yang dilakukan di lingkungan pengembangan/pengujian terisolasi, **bukan** User Acceptance Testing (UAT) bersama pengguna lapangan sungguhan.

---

## 2. Ruang Lingkup Pengujian

### 2.1 Termasuk dalam Ruang Lingkup (*In Scope*)
- **Modul A — Penyedia Jasa (`student`):** Registrasi, login/logout, profil perguruan tinggi & lokasi, pengajuan verifikasi KTM, manajemen portofolio, manajemen paket layanan (termasuk gerbang verifikasi & simulasi komisi), pesanan masuk, terima/tolak pesanan, unggah hasil pekerjaan, penanganan revisi, dan pemantauan status/riwayat.
- **Modul B — Pemesan Jasa (`umkm`):** Registrasi, login/logout, profil usaha, katalog layanan (pencarian, filter kategori, provinsi, harga, verifikasi), detail layanan & profil penyedia, pembuatan pesanan + brief 12 field, unggah bukti DP simulasi, pemantauan status pesanan, permintaan revisi (dan penegakan batas kuota), konfirmasi selesai, serta rating & ulasan.
- **Modul C — Admin (`admin`):** Login admin, dashboard statistik, manajemen pengguna (filter & ubah status aktif/tangguhkan), verifikasi mahasiswa, manajemen kategori & moderasi layanan, verifikasi bukti DP simulasi (setujui/tolak), manajemen & pembatalan pesanan, pengaturan & laporan komisi transaksi, serta proteksi akses khusus Admin dari peran lain.
- **Modul D — Validasi & Keamanan:** Penolakan login tidak valid, blokir akses tanpa autentikasi, blokir akses lintas peran (RBAC UI & Firestore Rules), validasi formulir & URL lampiran, penolakan format berkas tidak diizinkan (SVG/spoofing) dan ukuran berlebih, blokir akses berkas pesanan oleh non-peserta, validasi kepemilikan pesanan pada upload/download, serta perlindungan data pribadi (tanpa NIM di profil publik, kunci identitas mahasiswa terverifikasi, persetujuan privasi).
- **Verifikasi Teknis Build & Kualitas:** `npm run typecheck`, `npm test`, 3 suite pengujian Firebase Emulator (`auth`, `firestore`, `storage`), dan `npm run build`.

### 2.2 Di Luar Ruang Lingkup (*Out of Scope*)
- Pembayaran uang sungguhan melalui payment gateway atau escrow bank (pembayaran pada MVP bersifat **SIMULASI**).
- Pengujian beban trafik tinggi (*load/stress testing*) terhadap infrastruktur produksi Vercel atau Firebase.
- Modifikasi, penghapusan, atau injeksi data dummy pada database produksi `kampuskarya-mvp-853`.
- User Acceptance Testing (UAT) responden lapangan UMKM dan mahasiswa sungguhan.

---

## 3. Lingkungan & Isolasi Pengujian

Untuk menjamin keamanan data produksi, seluruh pengujian dijalankan secara terisolasi pada tiga lapisan:

| Lapisan | Lingkungan | Target Uji | Isolasi Produksi |
| --- | --- | --- | --- |
| **1. Automated Unit & Logic** | Node.js + `tsx --test` (`npm test`), `tsc --noEmit`, `next build` | State machine status pesanan, validator Zod, kebijakan auth, perhitungan komisi, validasi berkas & URL, alur bisnis memori | 100% lokal di memori |
| **2. Firebase Emulator Suite** | `firebase emulators:exec --project demo-kampuskarya --only auth,firestore,storage` | `firestore.rules`, `storage.rules`, Firebase Admin SDK `verifyIdToken`, 19 server API handler, keamanan upload/download (`SEC-01`–`SEC-14`), komisi server-side | 100% lokal (proyek emulator `demo-kampuskarya`) |
| **3. Black-Box Browser E2E** | Server lokal `http://localhost:3001` dijalankan dengan `NEXT_PUBLIC_APP_MODE=demo` | Interaksi UI end-to-end 3 peran (Penyedia Jasa, Pemesan Jasa, Admin), validasi form, responsivitas, dan pengambilan screenshot bukti asli | 100% lokal (`localStorage`), nol koneksi ke Firebase/Vercel produksi |
| **4. Pengujian Manual Khusus Produksi/Staging** | Akun uji khusus yang dikelola pemilik proyek (bukan data produksi pengguna lain) | Login Google OAuth live, penerimaan email verifikasi di kotak masuk nyata, dan streaming Private Vercel Blob live (`SEC-10` live) | Dijalankan manual oleh pemilik proyek — ditandai `NOT TESTED` sampai dilaksanakan |

---

## 4. Kriteria Status Pengujian & Prioritas Temuan

### 4.1 Definisi Status Test Case
- **`PASS`**: Skenario telah benar-benar dijalankan dan seluruh hasil aktual sesuai dengan hasil yang diharapkan, didukung bukti log atau screenshot.
- **`FAIL`**: Skenario telah dijalankan, tetapi hasil aktual menyimpang dari hasil yang diharapkan atau menimbulkan galat.
- **`BLOCKED`**: Skenario tidak dapat dijalankan karena prasyarat teknis atau keterbatasan lingkungan uji.
- **`NOT TESTED`**: Skenario belum dijalankan pada sesi pengujian saat ini.

### 4.2 Tingkat Prioritas Temuan
- **`Critical`**: Celah keamanan fatal, kebocoran data sensitif, rusaknya autentikasi/otorisasi, atau alur utama berhenti total tanpa solusi.
- **`High`**: Fitur inti tidak berfungsi sesuai spesifikasi bisnis atau validasi utama gagal ditegakkan.
- **`Medium`**: Kendala fungsional parsial, inkonsistensi antarmuka/pesan galat, atau kelemahan operasional non-fatal.
- **`Low`**: Perbaikan kosmetik minor, penyesuaian salinan teks, atau penyempurnaan dokumentasi.

---

## 5. Kriteria Masuk (*Entry Criteria*) & Kriteria Keluar (*Exit Criteria*)

- **Entry Criteria:**
  1. Kode sumber berada pada kondisi bersih (`git status` bersih) dan `npm install` telah terpenuhi.
  2. Server lokal dijalankan secara eksplisit dalam mode terisolasi (`NEXT_PUBLIC_APP_MODE=demo`) atau Firebase Emulator (`demo-kampuskarya`).
  3. Data dummy fiktif dan berkas contoh uji telah disiapkan pada `docs/CP5/dummy-data/`.
- **Exit Criteria:**
  1. `npm run typecheck`, `npm test`, 3 suite Firebase Emulator, dan `npm run build` selesai dijalankan dan hasilnya dicatat apa adanya.
  2. Seluruh skenario Black-Box Testing yang dapat dijalankan lokal telah dieksekusi di browser dengan bukti screenshot asli tersimpan di `docs/CP5/evidence/`.
  3. Setiap temuan yang muncul dicatat pada `07_LOG_TEMUAN_DAN_PERBAIKAN.md`, perbaikan aman telah diuji ulang pada `08_HASIL_PENGUJIAN_ULANG.md`, dan skenario yang memerlukan pengujian manual live ditandai jelas sebagai `NOT TESTED`.
  4. Formulir `05_FORM_EVALUASI_AHLI.md` dan `06_REKAP_EVALUASI_AHLI.md` siap diserahkan kepada evaluator dalam keadaan kosong.
