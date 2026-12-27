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

## Daftar Halaman Aplikasi (47 Rute Halaman)

### Halaman Publik & Legal (15 + Redirector)
1. `/` — Landing Page
2. `/katalog` — Katalog Layanan Nasional (filter kategori, 38 provinsi, harga, verifikasi)
3. `/layanan/[id]` — Detail Layanan & Pilihan Paket Harga Tetap
4. `/mahasiswa/[id]` — Profil Publik Mahasiswa & Portofolio (tanpa NIM/email/telepon)
5. `/tentang` — Tentang KampusKarya
6. `/cara-kerja` — Cara Kerja & Transparansi Komisi
7. `/faq` — FAQ
8. `/login` — Login (Email/Sandi + Google Sign-In)
9. `/register` — Registrasi UMKM / Mahasiswa (Email/Sandi + Google + Persetujuan UU PDP)
10. `/lengkapi-profil` — Lengkapi Profil Pasca-Google Sign-In
11. `/verifikasi-email` — Gerbang Verifikasi Email Wajib (Non-Admin)
12. `/syarat-ketentuan` — Syarat & Ketentuan (Draf MVP)
13. `/privasi` — Kebijakan Privasi (Draf UU PDP)
14. `/refund` — Kebijakan Pembatalan & Refund
15. `/kontak` — Kontak & Bantuan Pengelola (`GRUP A MPSI`)
16. `/dashboard` — Redirector otomatis sesuai peran aktif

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

### Dashboard Admin (11)
1. `/dashboard/admin` — Dashboard Statistik & Ringkasan Komisi
2. `/dashboard/admin/pengguna` — Manajemen Pengguna
3. `/dashboard/admin/verifikasi` — Verifikasi Mahasiswa (KTM Privat)
4. `/dashboard/admin/kategori` — Manajemen Kategori
5. `/dashboard/admin/layanan` — Manajemen Layanan
6. `/dashboard/admin/pesanan` — Manajemen Pesanan
7. `/dashboard/admin/pembayaran` — Verifikasi Pembayaran DP
8. `/dashboard/admin/komisi` — Pengaturan, Simulasi, Laporan & Koreksi Refund Komisi
9. `/dashboard/admin/monitoring` — Monitoring Pekerjaan
10. `/dashboard/admin/ulasan` — Manajemen Ulasan
11. `/dashboard/admin/laporan` — Laporan Transaksi & Log Admin
