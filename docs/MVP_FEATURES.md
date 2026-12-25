# Dokumentasi Fitur MVP & Hak Akses — KampusKarya

## Matriks Hak Akses Berdasarkan Peran

| Area / Fitur | Publik | UMKM | Mahasiswa | Admin |
| --- | :---: | :---: | :---: | :---: |
| Landing Page, Katalog, Detail Layanan, Profil Mahasiswa, Tentang, Cara Kerja, FAQ | Ya | Ya | Ya | Ya |
| Registrasi Akun (`umkm` / `student`) & Login | Ya | — | — | — |
| Profil Usaha UMKM | Tidak | Milik Sendiri | Tidak | Baca/Kelola |
| Membuat Pesanan & Mengisi Brief 12 Field | Tidak | Ya | Tidak | Tidak |
| Mengunggah Bukti DP Simulasi | Tidak | Pesanan Sendiri | Tidak | Tidak |
| Meminta Revisi (sesuai kuota paket) & Konfirmasi Selesai | Tidak | Pesanan Sendiri | Tidak | Tidak |
| Memberikan Rating & Ulasan (setelah selesai) | Tidak | Pesanan Sendiri | Tidak | Tidak |
| Profil Mahasiswa, Pengajuan Verifikasi KTM, CRUD Portofolio & Paket Layanan | Tidak | Tidak | Milik Sendiri | Moderasi |
| Menerima/Menolak Pesanan Masuk & Upload Hasil Pekerjaan | Tidak | Tidak | Pesanan Sendiri | Tidak |
| Verifikasi Mahasiswa, Verifikasi DP Simulasi, Manajemen Pengguna/Kategori/Layanan/Ulasan, Laporan & Log Audit | Tidak | Tidak | Tidak | Ya |

---

## Daftar Halaman Aplikasi (40 Halaman)

### Halaman Publik (9)
1. `/` — Landing Page
2. `/katalog` — Katalog Layanan
3. `/layanan/[id]` — Detail Layanan & Pilihan Paket
4. `/mahasiswa/[id]` — Profil Publik Mahasiswa & Portofolio
5. `/tentang` — Tentang KampusKarya
6. `/cara-kerja` — Cara Kerja
7. `/faq` — FAQ
8. `/login` — Login (dengan panel Akun Demo Cepat pada Mode DEMO)
9. `/register` — Registrasi UMKM / Mahasiswa

### Dashboard UMKM (10)
1. `/dashboard/umkm` — Dashboard Utama
2. `/dashboard/umkm/profil` — Profil Usaha
3. `/dashboard/umkm/jelajahi` — Jelajahi Layanan
4. `/dashboard/umkm/pesanan` — Pesanan Saya
5. `/dashboard/umkm/pesanan/baru` — Formulir Brief Pemesanan
6. `/dashboard/umkm/pesanan/[id]` — Detail Pesanan (DP Simulasi, Revisi, Konfirmasi Selesai, Ulasan)
7. `/dashboard/umkm/pembayaran` — Pembayaran Simulasi
8. `/dashboard/umkm/transaksi` — Riwayat Transaksi & Ekspor CSV
9. `/dashboard/umkm/ulasan` — Ulasan
10. `/dashboard/umkm/pengaturan` — Pengaturan Akun

### Dashboard Mahasiswa (11)
1. `/dashboard/mahasiswa` — Dashboard Utama
2. `/dashboard/mahasiswa/profil` — Profil Mahasiswa & Pengajuan Verifikasi
3. `/dashboard/mahasiswa/portofolio` — Manajemen Portofolio
4. `/dashboard/mahasiswa/layanan` — Manajemen Paket Layanan
5. `/dashboard/mahasiswa/pesanan` — Pesanan Masuk
6. `/dashboard/mahasiswa/pesanan/[id]` — Detail Pesanan & Brief
7. `/dashboard/mahasiswa/pekerjaan` — Pekerjaan Berlangsung
8. `/dashboard/mahasiswa/upload` — Upload Hasil Pekerjaan
9. `/dashboard/mahasiswa/riwayat` — Riwayat Pekerjaan & Pendapatan Tercatat
10. `/dashboard/mahasiswa/ulasan` — Ulasan Pelanggan
11. `/dashboard/mahasiswa/pengaturan` — Pengaturan Akun

### Dashboard Admin (10)
1. `/dashboard/admin` — Dashboard Statistik
2. `/dashboard/admin/pengguna` — Manajemen Pengguna
3. `/dashboard/admin/verifikasi` — Verifikasi Mahasiswa
4. `/dashboard/admin/kategori` — Manajemen Kategori
5. `/dashboard/admin/layanan` — Manajemen Layanan
6. `/dashboard/admin/pesanan` — Manajemen Pesanan
7. `/dashboard/admin/pembayaran` — Verifikasi Pembayaran Simulasi
8. `/dashboard/admin/monitoring` — Monitoring Pekerjaan
9. `/dashboard/admin/ulasan` — Manajemen Ulasan
10. `/dashboard/admin/laporan` — Laporan Transaksi Simulasi & Log Admin
