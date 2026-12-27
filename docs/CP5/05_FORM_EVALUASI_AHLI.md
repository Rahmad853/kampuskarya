# 05 — Formulir Evaluasi Ahli (Expert Review) — KampusKarya

> **Penegasan Metodologi:**
> Formulir ini adalah instrumen **Evaluasi Ahli (*Expert Review*)** yang ditujukan bagi dosen pembimbing, praktisi rekayasa perangkat lunak, desainer UI/UX, atau akademisi sistem informasi untuk menilai kualitas sistem **KampusKarya**. Evaluasi ahli **bukan** merupakan *User Acceptance Testing* (UAT) calon pengguna akhir (UMKM/mahasiswa lapangan). Seluruh kolom penilaian di bawah ini **sengaja dikosongkan** untuk diisi langsung oleh evaluator sebenarnya.

---

## A. Petunjuk Pelaksanaan bagi Evaluator

1. **Akses Aplikasi:**
   - **Versi Online:** `https://kampuskarya.vercel.app` (menggunakan backend Firebase; pendaftaran akun uji baru memerlukan verifikasi email, atau gunakan akun uji yang diberikan oleh tim pengembang secara terpisah — **jangan** cantumkan kata sandi pada dokumen ini).
   - **Versi Lokal (Mode DEMO Terisolasi):** Jalankan `npm run dev` pada mode demo lokal (`NEXT_PUBLIC_APP_MODE=demo`), buka `http://localhost:3001/login`, lalu manfaatkan panel **Akun Demo Cepat** untuk mencoba tiga peran (`student`, `umkm`, `admin`).
2. **Alur yang Disarankan untuk Dicoba (15–30 menit):**
   - Menjelajahi Halaman Beranda (`/`), Katalog Layanan (`/katalog`) dengan filter kategori & provinsi, Detail Layanan (`/layanan/[id]`), Profil Penyedia Jasa (`/mahasiswa/[id]`), Cara Kerja (`/cara-kerja`), FAQ (`/faq`), serta halaman kebijakan (`/syarat-ketentuan`, `/privasi`, `/refund`, `/kontak`).
   - Mencoba pendaftaran atau login sebagai **Pemesan Jasa (`umkm`)**: mengisi profil usaha, memesan jasa melalui formulir brief standar 12 field, mengunggah bukti pembayaran DP **simulasi**, memeriksa status pesanan, meminta revisi, mengonfirmasi selesai, dan memberikan ulasan.
   - Mencoba peran **Penyedia Jasa (`student`)**: melengkapi profil perguruan tinggi & lokasi, memeriksa verifikasi KTM, mengelola portofolio & paket layanan (termasuk perkiraan komisi), menerima/menolak pesanan, serta mengunggah hasil pekerjaan.
   - Mencoba peran **Admin (`admin`)**: meninjau dashboard statistik, verifikasi mahasiswa, verifikasi bukti DP simulasi, manajemen pengguna/layanan/pesanan, dan pengaturan komisi transaksi.
   - Menguji tampilan pada layar desktop maupun layar ponsel (*responsive*).
3. **Catatan Pembayaran MVP:** Pembayaran DP pada versi MVP ini bersifat **SIMULASI** untuk pengujian alur kerja dan tidak memproses uang sungguhan.
4. **Pengisian Penilaian:** Berikan skor 1–4 pada setiap aspek, tuliskan komentar/rekomendasi secara objektif, lalu pilih satu kesimpulan akhir.

---

## B. Informasi Evaluator

*(Diisi langsung oleh evaluator)*

| Field | Isian Evaluator |
| --- | --- |
| **Nama Lengkap Evaluator** | |
| **Bidang Keahlian** | *(mis. Rekayasa Perangkat Lunak / UI-UX / Keamanan Sistem / Sistem Informasi)* |
| **Instansi / Profesi** *(opsional)* | |
| **Tanggal Evaluasi** | |
| **Versi / URL yang Dievaluasi** | *(mis. https://kampuskarya.vercel.app atau Mode DEMO Lokal)* |

---

## C. Skala Penilaian

| Skor | Keterangan | Deskripsi Singkat |
| :---: | --- | --- |
| **1** | **Sangat Kurang** | Tidak memenuhi kebutuhan dasar; banyak kesalahan/hambatan kritis. |
| **2** | **Kurang** | Sebagian berjalan, tetapi masih banyak kekurangan signifikan yang perlu diperbaiki. |
| **3** | **Baik** | Berfungsi baik dan sesuai tujuan MVP dengan catatan penyempurnaan minor. |
| **4** | **Sangat Baik** | Sangat rapi, jelas, konsisten, dan memenuhi standar kualitas yang diharapkan. |

---

## D. Lembar Penilaian Aspek Sistem

*(Berikan tanda `✓` pada kolom skor yang sesuai atau tuliskan angka `1`–`4`)*

| No | Aspek Penilaian | Indikator Pengamatan | 1 (Sangat Kurang) | 2 (Kurang) | 3 (Baik) | 4 (Sangat Baik) | Catatan Singkat Evaluator |
| :---: | --- | --- | :---: | :---: | :---: | :---: | --- |
| 1 | **Fungsionalitas Sistem** | Kesesuaian fitur utama Penyedia Jasa, Pemesan Jasa, dan Admin; tidak ada tombol mati atau galat kritis. | | | | | |
| 2 | **Kemudahan Penggunaan** | Kejelasan alur tugas, keterbacaan formulir, dan kemudahan pengguna baru memahami cara kerja platform. | | | | | |
| 3 | **Navigasi Website** | Struktur menu publik & sidebar dashboard logis, konsisten, mudah diakses di desktop dan ponsel. | | | | | |
| 4 | **Konsistensi Tampilan** | Keselarasan warna, tipografi, komponen tombol, tabel, badge status, dan tata letak lintas halaman. | | | | | |
| 5 | **Kejelasan Informasi** | Kejelasan penjelasan konsep nasional, label pembayaran SIMULASI, batas revisi, komisi, dan halaman kebijakan. | | | | | |
| 6 | **Alur Pemesanan** | Keteraturan alur mulai dari pemilihan paket, brief 12 field, konfirmasi penyedia, DP simulasi, verifikasi admin, revisi terbatas, selesai, hingga ulasan. | | | | | |
| 7 | **Validasi Input** | Ketepatan pesan galat saat data kosong/tidak valid, pembatasan format & ukuran file, serta pencegahan aksi tidak sah. | | | | | |
| 8 | **Keamanan Dasar** | Pembatasan akses berbasis peran (`student`, `umkm`, `admin`), perlindungan dokumen privat (KTM & bukti DP), dan privasi data pribadi (tanpa NIM publik). | | | | | |
| 9 | **Kesesuaian dengan Kebutuhan Marketplace Jasa** | Relevansi fitur MVP dalam menyelesaikan masalah kolaborasi mahasiswa dan UMKM di Indonesia. | | | | | |

**Total Skor (Maksimal 36):** `______ / 36` &nbsp;&nbsp;|&nbsp;&nbsp; **Rata-Rata Skor:** `______ / 4,00`

---

## E. Komentar Umum, Kelebihan, Kekurangan, & Rekomendasi Evaluator

**1. Hal yang sudah baik pada KampusKarya:**
> *(Diisi oleh evaluator)*
>
> &nbsp;

**2. Kekurangan atau kendala yang ditemukan saat evaluasi:**
> *(Diisi oleh evaluator)*
>
> &nbsp;

**3. Rekomendasi perbaikan prioritas sebelum digunakan lebih luas:**
> *(Diisi oleh evaluator)*
>
> &nbsp;

---

## F. Kesimpulan Evaluator

Berikan tanda `✓` pada salah satu pilihan berikut:

- `[ ]` **Layak** — Sistem siap digunakan/didemonstrasikan tanpa perubahan wajib.
- `[ ]` **Layak dengan Perbaikan** — Sistem dapat digunakan setelah memperbaiki catatan rekomendasi pada Bagian E.
- `[ ]` **Belum Layak** — Sistem masih memerlukan perbaikan mendasar sebelum digunakan.

---

## G. Pengesahan Evaluator

| | |
| --- | --- |
| **Tempat & Tanggal** | |
| **Nama Evaluator** | |
| **Tanda Tangan / Paraf** | |

---

*Versi spreadsheet siap isi tersedia pada [05_FORM_EVALUASI_AHLI.csv](./05_FORM_EVALUASI_AHLI.csv).*
