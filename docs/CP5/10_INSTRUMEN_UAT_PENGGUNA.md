# 10 — Instrumen User Acceptance Testing (UAT) & Validasi Harga UMKM — KampusKarya

> **Status Pelaksanaan:** **SIAP DILAKSANAKAN OLEH TIM (Belum Terisi Data Responden)**
>
> **Google Form UAT Live (Siap Disebar ke Responden):** https://docs.google.com/forms/d/e/1FAIpQLSdA8Tfi9eXH9AhYtFH9MGdSMqnfcGloBYoD1EIyTifB-1SCUQ/viewform
>
> Dokumen ini disusun sebagai panduan dan lembar pengumpulan umpan balik nyata kepada **10 calon pengguna** (**5 UMKM** dan **5 Mahasiswa**) sesuai target `PLAN-06` (`TC-06`: tingkat keberhasilan mandiri ≥80% dan skor kepuasan ≥4,0/5,0) sekaligus menjawab **validasi ulang kemauan membayar / harga wajar UMKM (Asumsi A2 / Risiko R-01 / WBS 4.1.2)** untuk rentang paket mikro **Rp35.000 – Rp150.000**.
>
> **Prinsip Integritas:** Seluruh tabel hasil di bagian akhir **sengaja dikosongkan** hingga tim melaksanakan uji coba langsung bersama responden dan melampirkan foto bukti pelaksanaan.

---

## 1. Panduan Pelaksanaan UAT Lapangan (10–15 Menit per Responden)

1. **Target Responden:** 5 pelaku UMKM (diutamakan warung makan/kuliner kantin UIN Alauddin Makassar Samata atau UMKM sekitar) dan 5 mahasiswa berketerampilan digital (semester 3–7).
2. **Waktu yang Disarankan:** Di luar jam sibuk makan siang kantin (sekitar pukul 14.00–16.00 WITA, sesuai mitigasi Risiko `R-05`).
3. **Media Uji:** Ponsel responden atau laptop/ponsel tim membuka **`https://kampuskarya.vercel.app/`**.
4. **Aturan Pengamatan (*Think-Aloud*):**
   - Minta responden mencoba menyelesaikan tugas secara mandiri terlebih dahulu tanpa diarahkan berlebihan.
   - Catat apakah responden berhasil menyelesaikan tugas **Mandiri**, **Dengan Bantuan**, atau **Gagal**, serta catat bagian mana yang membingungkan.
   - Ambil foto dokumentasi pelaksanaan (dengan izin responden) untuk diarsipkan di folder Drive `Bukti UAT CP5`.

---

## 2. Daftar Tugas Uji (*Task Scenarios*)

### A. Untuk Responden UMKM (5 Orang — `UAT-UMKM-01` s/d `UAT-UMKM-05`)

| Kode Tugas | Skenario Tugas yang Dicoba Responden | Kriteria Berhasil Mandiri |
| :---: | --- | --- |
| `T-U1` | Buka `https://kampuskarya.vercel.app/katalog`, cari layanan desain menu/poster, dan lihat detail paket harga tetap + batas revisi. | Responden menemukan layanan dan dapat menyebutkan harga, estimasi hari, serta batas revisi paket. |
| `T-U2` | Buka profil publik mahasiswa penyedia jasa dan tinjau portofolio serta status verifikasinya. | Responden menemukan halaman profil, portofolio, dan lencana `Terverifikasi`. |
| `T-U3` | Coba masuk sebagai UMKM (daftar akun atau gunakan akun uji yang disediakan tim) dan isi **Formulir Brief Kerja Standar** untuk memesan paket. | Responden memahami seluruh kolom brief dan berhasil mengirim pesanan. |
| `T-U4` | Pahami alur pembayaran DP bertahap (unggah bukti transfer & verifikasi Admin), batas revisi terbatas, serta fitur pemberian rating/ulasan. | Responden memahami tahapan pembayaran DP manual dan tidak bingung dengan alur revisi. |

### B. Untuk Responden Mahasiswa (5 Orang — `UAT-MHS-01` s/d `UAT-MHS-05`)

| Kode Tugas | Skenario Tugas yang Dicoba Responden | Kriteria Berhasil Mandiri |
| :---: | --- | --- |
| `T-M1` | Buka `https://kampuskarya.vercel.app/register?role=student` atau masuk ke dashboard mahasiswa, tinjau alur verifikasi KTM privat dan kunci identitas. | Responden memahami syarat verifikasi KTM sebelum menerbitkan layanan. |
| `T-M2` | Tinjau halaman **Manajemen Paket Layanan** dan formulir pembuatan paket harga tetap (beserta pratinjau komisi & pendapatan bersih). | Responden memahami cara menetapkan harga, durasi, batas revisi, dan potongan komisi berbasis keberhasilan. |
| `T-M3` | Buka detail pesanan masuk, baca formulir brief 12 poin, lalu tinjau tombol terima/tolak serta form unggah hasil pekerjaan. | Responden merasa brief sudah cukup jelas untuk mulai bekerja dan memahami alur pengiriman hasil. |
| `T-M4` | Tinjau halaman portofolio, riwayat pekerjaan, dan tampilan profil publik. | Responden menilai tampilan profil & portofolio layak untuk ditunjukkan ke klien UMKM. |

---

## 3. Kuesioner Kepuasan UAT (Skala Likert 1 – 5)

*Skala: `1 = Sangat Tidak Setuju`, `2 = Tidak Setuju`, `3 = Cukup`, `4 = Setuju`, `5 = Sangat Setuju`*

| Kode | Pernyataan Penilaian | Target Kelompok | Skor (1–5) |
| :---: | --- | :---: | :---: |
| `Q1` | Tampilan website KampusKarya rapi, mudah dibaca, dan nyaman digunakan di ponsel maupun laptop. | UMKM & Mahasiswa | `[ ]` |
| `Q2` | Alur pemesanan/penerimaan jasa (katalog → brief → DP → hasil → revisi → ulasan) mudah dipahami tanpa bingung. | UMKM & Mahasiswa | `[ ]` |
| `Q3` | Formulir brief kerja standar dan batas revisi terukur membantu mencegah kesalahpahaman kerja. | UMKM & Mahasiswa | `[ ]` |
| `Q4` | Informasi harga tetap, portofolio terverifikasi, dan verifikasi Admin meningkatkan rasa percaya untuk bekerja sama. | UMKM & Mahasiswa | `[ ]` |
| `Q5` | Saya berminat menggunakan KampusKarya apabila platform ini resmi beroperasi untuk kebutuhan nyata saya. | UMKM & Mahasiswa | `[ ]` |

### Pertanyaan Khusus Validasi Ulang Harga Wajar UMKM (Penutupan Asumsi A2 / Risiko R-01)
*(Khusus ditanyakan ke 5 responden UMKM)*

1. **Kewajaran Rentang Harga Paket Mikro:** Untuk jasa desain daftar menu/poster promo/katalog WhatsApp oleh mahasiswa terverifikasi dengan harga **Rp35.000 – Rp150.000** (mis. Paket Dasar Rp45.000 dengan 1x revisi), menurut Bapak/Ibu harga tersebut:
   - `[ ]` Sangat terjangkau & bersedia membayar
   - `[ ]` Cukup wajar, bersedia mencoba jika contoh hasil sesuai
   - `[ ]` Masih terlalu mahal (sebutkan batas harga wajar: `Rp __________`)
2. **Kesediaan Membayar DP Bertahap (50%):** Apakah Bapak/Ibu bersedia membayar uang muka (DP) 50% terlebih dahulu apabila diverifikasi Admin sebelum pekerjaan dimulai?
   - `[ ]` Bersedia &nbsp;&nbsp; `[ ]` Bersedia jika nominal kecil (≤ Rp50.000) &nbsp;&nbsp; `[ ]` Belum bersedia (alasan: `__________`)
3. **Pertanyaan Terbuka (Semua Responden):**
   - Bagian apa yang paling disukai dari KampusKarya? `______________________________`
   - Bagian apa yang masih membingungkan atau perlu diperbaiki? `______________________________`

---

## 4. Lembar Rekapitulasi Hasil UAT (Kosong — Diisi Setelah Pelaksanaan Lapangan)

### 4.1 Rekapitulasi Keberhasilan Tugas & Skor Kepuasan

| ID | Inisial / Profil | Peran | Tugas Berhasil Mandiri (dari 4) | Q1 | Q2 | Q3 | Q4 | Q5 | Rata-Rata | Ringkasan Umpan Balik & Saran Perbaikan | Link Foto Bukti |
| :---: | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | --- | --- |
| `UAT-U1` | *[Belum diisi]* | UMKM | — / 4 | — | — | — | — | — | — | *[Menunggu pelaksanaan UAT]* | — |
| `UAT-U2` | *[Belum diisi]* | UMKM | — / 4 | — | — | — | — | — | — | *[Menunggu pelaksanaan UAT]* | — |
| `UAT-U3` | *[Belum diisi]* | UMKM | — / 4 | — | — | — | — | — | — | *[Menunggu pelaksanaan UAT]* | — |
| `UAT-U4` | *[Belum diisi]* | UMKM | — / 4 | — | — | — | — | — | — | *[Menunggu pelaksanaan UAT]* | — |
| `UAT-U5` | *[Belum diisi]* | UMKM | — / 4 | — | — | — | — | — | — | *[Menunggu pelaksanaan UAT]* | — |
| `UAT-M1` | *[Belum diisi]* | Mahasiswa | — / 4 | — | — | — | — | — | — | *[Menunggu pelaksanaan UAT]* | — |
| `UAT-M2` | *[Belum diisi]* | Mahasiswa | — / 4 | — | — | — | — | — | — | *[Menunggu pelaksanaan UAT]* | — |
| `UAT-M3` | *[Belum diisi]* | Mahasiswa | — / 4 | — | — | — | — | — | — | *[Menunggu pelaksanaan UAT]* | — |
| `UAT-M4` | *[Belum diisi]* | Mahasiswa | — / 4 | — | — | — | — | — | — | *[Menunggu pelaksanaan UAT]* | — |
| `UAT-M5` | *[Belum diisi]* | Mahasiswa | — / 4 | — | — | — | — | — | — | *[Menunggu pelaksanaan UAT]* | — |

### 4.2 Rekap Validasi Ulang Asumsi A2 (Kesediaan Membayar Paket Mikro UMKM)

| Indikator Target (`PLAN-06`) | Target | Hasil Aktual UAT | Status |
| --- | :---: | :---: | :---: |
| Persentase responden menyelesaikan tugas utama secara mandiri | ≥ 80% (≥ 8/10) | *[Menunggu data]* | `PENDING` |
| Rata-rata skor kepuasan UAT (skala 1–5) | ≥ 4,0 / 5,0 | *[Menunggu data]* | `PENDING` |
| UMKM menyatakan paket harga mikro Rp35.000–Rp150.000 wajar & bersedia bayar (Asumsi A2) | ≥ 4/5 UMKM | *[Menunggu data]* | `PENDING` |

*Versi tabel siap olah (Excel/Google Sheets) tersedia di [10_INSTRUMEN_UAT_PENGGUNA.csv](./10_INSTRUMEN_UAT_PENGGUNA.csv).*
