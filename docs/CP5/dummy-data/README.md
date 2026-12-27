# Data Dummy Pengujian Fungsional (CP5) — KampusKarya

Folder ini menyimpan spesifikasi dan berkas fixture **data dummy fiktif** yang digunakan untuk **simulasi pengujian fungsional (*Black-Box Testing*)** KampusKarya pada Checkpoint 5.

> **Kepatuhan Keamanan & Etika Data:**
> 1. Seluruh nama, usaha, email, nomor telepon, dan berkas pada folder ini adalah **100% FIKTIF** (bukan data pribadi orang sungguhan).
> 2. **TIDAK ADA** kata sandi (*password*), token autentikasi, API key privat, maupun konfigurasi rahasia Firebase/Vercel yang disimpan di folder ini.
> 3. Pengujian menggunakan data ini **HANYA** dilakukan pada lingkungan lokal terisolasi (`NEXT_PUBLIC_APP_MODE=demo` di `http://localhost:3001`) atau **Firebase Emulator Suite** (`demo-kampuskarya`). **Jangan pernah** mengimpor data dummy ini ke database produksi `kampuskarya-mvp-853`.

---

## 1. Daftar File Fixture di Folder Ini

| File | Jenis | Kegunaan dalam Pengujian CP5 |
| --- | --- | --- |
| `dummy-dataset-cp5.json` | JSON Fixture | Referensi terstruktur akun dummy, profil penyedia & pemesan, katalog jasa, pesanan, brief 12 field, bukti DP simulasi, hasil kerja, dan permintaan revisi |
| `bukti-dp-simulasi-dummy.png` | Gambar PNG (valid, kecil) | Berkas bukti pembayaran DP simulasi bertanda **DUMMY** untuk uji unggah (`TC-B08`, `TC-D08`) |
| `hasil-pekerjaan-dummy.png` | Gambar PNG (valid, kecil) | Berkas hasil pekerjaan contoh untuk uji unggah penyedia jasa (`TC-A08`, `TC-A09`) |
| `referensi-revisi-dummy.png` | Gambar PNG (valid, kecil) | Berkas lampiran permintaan revisi pemesan jasa (`TC-B10`) |
| `ktm-mahasiswa-dummy.png` | Gambar PNG (valid, kecil) | Berkas simulasi kartu mahasiswa bertanda **DUMMY** untuk uji pengajuan verifikasi (`TC-A03`) |
| `file-tidak-diizinkan-test.svg` | Berkas SVG (uji negatif) | Berkas uji keamanan untuk memastikan server/validator menolak format SVG/aktif (`TC-D05`) |

> **Catatan Uji Ukuran Berlebih (`TC-D06`):** Berkas > 4,5 MB **tidak disimpan** di repository Git agar ukuran repo tetap ringan. Untuk pengujian manual berkas ukuran berlebih, buat berkas sementara di luar repo (misalnya via PowerShell):
> ```powershell
> $bytes = New-Object byte[] (5 * 1024 * 1024); $bytes[0]=0x89; $bytes[1]=0x50; $bytes[2]=0x4E; $bytes[3]=0x47
> [IO.File]::WriteAllBytes("$env:TEMP\oversize-5mb-dummy.png", $bytes)
> ```
> Pengujian ukuran berlebih juga sudah diverifikasi otomatis pada `tests/upload-security.test.ts` dan `scripts/test-upload-security-emulator.ts`.

---

## 2. Pemetaan Akun Dummy Lokal (Mode DEMO)

Pada Mode DEMO lokal (`NEXT_PUBLIC_APP_MODE=demo`), sistem secara otomatis menyediakan seed data bawaan di `src/data/demo/seed.ts` beserta tombol **Akun Demo Cepat** di halaman `/login` (sehingga penguji tidak perlu mengetik kata sandi secara manual dan tidak ada kata sandi yang perlu dicantumkan pada dokumentasi):

| Kode | Role Internal | Istilah Tampilan | Email Dummy | Status Awal pada Seed |
| :---: | :---: | --- | --- | --- |
| `ACC-STU-1` | `student` | Penyedia Jasa (Mahasiswa) | `rafi@demo.kampuskarya.id` | Terverifikasi (`verified`), 3 layanan aktif |
| `ACC-STU-2` | `student` | Penyedia Jasa (Mahasiswa) | `nadia@demo.kampuskarya.id` | Terverifikasi (`verified`), 3 layanan aktif |
| `ACC-STU-3` | `student` | Penyedia Jasa (Mahasiswa) | `fajar@demo.kampuskarya.id` | Menunggu verifikasi (`pending`) |
| `ACC-UMKM-1` | `umkm` | Pemesan Jasa (UMKM) | `kopisamata@demo.kampuskarya.id` | Aktif, memiliki pesanan berjalan & selesai |
| `ACC-UMKM-2` | `umkm` | Pemesan Jasa (UMKM) | `ayambakar@demo.kampuskarya.id` | Aktif, memiliki pesanan menunggu konfirmasi & review |
| `ACC-UMKM-3` | `umkm` | Pemesan Jasa (UMKM) | `hijabnirmala@demo.kampuskarya.id` | Aktif, memiliki pesanan pada tahap verifikasi DP |
| `ACC-ADM-1` | `admin` | Admin | `admin@demo.kampuskarya.id` | Aktif (khusus Mode DEMO lokal; sudah dihapus dari produksi) |

### Akun Baru yang Dibuat Saat Simulasi Registrasi CP5 (Lokal / Emulator)
- **Penyedia Jasa Baru (CP5):** `sari.dummy.cp5@dummy.kampuskarya.test` — Sari Wulandari (DUMMY CP5), Universitas Diponegoro, Semarang, Jawa Tengah.
- **Pemesan Jasa Baru (CP5):** `budi.umkm.cp5@dummy.kampuskarya.test` — Keripik Tempe Nusantara (DUMMY CP5), pemilik Budi Santoso (DUMMY), Malang, Jawa Timur.
- **Kredensial Uji:** Gunakan kata sandi acak minimal 8 karakter saat mengisi formulir secara lokal; jangan pernah menyimpan kata sandi tersebut ke Git atau dokumentasi.

---

## 3. Cara Mengulang / Membersihkan Data Uji Lokal

1. Untuk mereset data Mode DEMO ke kondisi seed awal yang bersih:
   - Buka DevTools browser (`F12`) → **Application** → **Local Storage** → `http://localhost:3001` → hapus kunci `kampuskarya_demo_db_v1` (atau gunakan jendela Incognito baru), lalu muat ulang halaman.
2. Untuk pengujian keamanan backend & rules:
   - Firebase Emulator (`--project demo-kampuskarya`) selalu memulai dari memori kosong dan otomatis membersihkan data saat proses selesai.
