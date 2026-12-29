# 10 — Instrumen User Acceptance Testing (UAT) & Validasi Harga UMKM — KampusKarya

> **Status Pelaksanaan:** **BERJALAN — 8 JAWABAN MASUK (7 Responden Eksternal Independen: 3 UMKM + 4 Mahasiswa, serta 1 Uji Internal Tim — Menunggu +2 UMKM & +1 Mahasiswa Eksternal untuk 10/10 Target `PLAN-06`)**
>
> **Google Form UAT Live (Masih Terbuka untuk 3 Responden Tambahan):** https://docs.google.com/forms/d/e/1FAIpQLSdA8Tfi9eXH9AhYtFH9MGdSMqnfcGloBYoD1EIyTifB-1SCUQ/viewform
>
> Dokumen ini memuat panduan pelaksanaan sekaligus **rekapitulasi aktual hasil User Acceptance Testing (UAT) gelombang 1 (28–29 Desember 2026)** kepada calon pengguna sesuai target `PLAN-06` (`TC-06`: tingkat keberhasilan mandiri ≥80% dan skor kepuasan ≥4,0/5,0) serta **validasi ulang kemauan membayar / harga wajar UMKM (Asumsi A2 / Risiko R-01 / WBS 4.1.2)** untuk rentang paket mikro **Rp35.000 – Rp150.000**.
>
> **Prinsip Integritas & Privasi:** Seluruh data di bawah diambil *verbatim* dari jawaban asli Google Form per 29 Desember 2026 (nomor WhatsApp responden tidak dipublikasikan demi privasi). Satu entri dari anggota tim (`Rahmat ubaidillah`) dipisahkan dari sampel eksternal agar hasil UAT tetap objektif dan independen. Tiga slot tersisa (`UAT-U4`, `UAT-U5`, `UAT-M5`) sengaja dibiarkan kosong hingga responden nyata tambahan mengisi formulir.
>
> **Akun Uji Lingkungan UAT:** Untuk mempercepat pengujian lapangan tanpa hambatan registrasi awal, tim menyediakan 10 akun pinjaman uji terverifikasi (5 akun Mahasiswa lengkap dengan 5 paket layanan mikro aktif di `/katalog` + 5 akun UMKM aktif) yang dioperasikan langsung oleh responden nyata.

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

## 4. Lembar Rekapitulasi Hasil UAT Aktual (Per 29 Desember 2026 — 7 Eksternal + 1 Uji Internal)

### 4.1 Rekapitulasi Keberhasilan Tugas & Skor Kepuasan (7 Responden Eksternal Independen)

| ID | Responden / Profil | Peran | Tanggal | Tugas Mandiri (dari 4) | Q1 | Q2 | Q3 | Q4 | Q5 | Rata-Rata | Ringkasan Umpan Balik & Saran Perbaikan | Bukti |
| :---: | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | --- | :---: |
| `UAT-U1` | Muh. Said Nursi Iztihar (*risolkuyyyy*) | UMKM | 28/12/26 | 4 / 4 | 5 | 5 | 5 | 5 | 5 | **5,00** | Disukai: *"mudah di akses"*. Kritik: *"ui ux nya, jellek tampilan nya"* → **Diperbaiki (`UAT-FB-01`, commit `f9dd743`)** | Google Form #1 |
| `UAT-U2` | Jusnia (*gorengan*) | UMKM | 28/12/26 | 0 / 4 *(bantuan penuh)* | 5 | 5 | 5 | 5 | 4 | **4,80** | Disukai: *"alur web nya"*. Kritik: *"transaksi"* → **Diperbaiki (`UAT-FB-02`, stepper & panduan transaksi `f9dd743`)** | Google Form #2 |
| `UAT-U3` | Putra (*minuman*) | UMKM | 28/12/26 | 3 / 4 | 4 | 5 | 5 | 5 | 5 | **4,80** | Disukai: *"tampilannya"*. Saran: *"tidak ada sudah bagus secara alur"* | Google Form #3 |
| `UAT-U4` | *[Menunggu responden UMKM #4]* | UMKM | — | — / 4 | — | — | — | — | — | — | *[Menunggu pengisian Google Form]* | — |
| `UAT-U5` | *[Menunggu responden UMKM #5]* | UMKM | — | — / 4 | — | — | — | — | — | — | *[Menunggu pengisian Google Form]* | — |
| `UAT-M1` | Mishbah Zaim (*Semester 3*) | Mahasiswa | 28/12/26 | 0 / 4 *(bantuan penuh)* | 5 | 5 | 5 | 5 | 5 | **5,00** | Disukai: *"Bisa masuk Tanpa buat akun"*. Saran: *"Tidak ada yang mau di tambahkan atau mau di perbaiki"* | Google Form #4 |
| `UAT-M2` | Angka Btp (*Semester 3*) | Mahasiswa | 29/12/26 | 4 / 4 | 5 | 5 | 5 | 5 | 5 | **5,00** | Disukai: *"alurnya sangat lengkap untuk sekedar tugss kuliah"*. Saran: *"semuanya bagus"* | Google Form #6 |
| `UAT-M3` | Muh. Rifki Anugrah (*Semester 3*) | Mahasiswa | 29/12/26 | 4 / 4 | 5 | 5 | 5 | 5 | 5 | **5,00** | Disukai: *"Web ini mempertemukan 2 user yaitu mahasiswa dan umkm, menurut saya itu menarik"*. Saran: *"Semuanya bagus"* | Google Form #7 |
| `UAT-M4` | Lita (*Sistem Informasi Sem. 3*) | Mahasiswa | 29/12/26 | 4 / 4 | 3 | 3 | 3 | 3 | 3 | **3,00** | Disukai: *"banyak layanan unggulan sehingga dapat membantu banyak mahasiswa"*. Saran: *"tidak ada yang perlu diperbaiki"* | Google Form #8 |
| `UAT-M5` | *[Menunggu responden Mahasiswa #5 eksternal]* | Mahasiswa | — | — / 4 | — | — | — | — | — | — | *[Menunggu 1 mahasiswa di luar tim]* | — |
| — | **Rata-Rata 7 Responden Eksternal** | **3 UMKM + 4 Mhs** | **28–29/12** | **5/7 (71,4%) mandiri ≥3/4** | **4,57** | **4,71** | **4,71** | **4,71** | **4,57** | **4,66 / 5,0** | **2 masukan kritis UMKM langsung ditindaklanjuti pada commit `f9dd743`** | [Screenshot Form](./evidence/06_rekap_google_form_uat_8_responden.png) |

*Catatan Transparansi Sampel:* Terdapat 1 entri tambahan di Google Form (`Google Form #5`, 28/12/2026 pukul 20.01) atas nama **Rahmat Ubaidillah** (anggota tim / System Analyst; 4/4 mandiri, Q1–Q5 = 5,00). Demi menjaga independensi UAT, entri tersebut dicatat sebagai **uji internal tim** dan tidak digabungkan ke 7 responden eksternal di atas *(bila menghitung seluruh 8 jawaban Google Form, rata-rata skor = `4,70 / 5,0` dan keberhasilan mandiri = `6/8` atau `75,0%`)*.

### 4.2 Rekap Validasi Ulang Asumsi A2 (Kesediaan Membayar Paket Mikro UMKM)

| ID UMKM | Profil Usaha | Pendapat Harga Paket Mikro Rp35rb–Rp150rb | Catatan Kisaran Harga | Kesediaan DP 50% (Verifikasi Admin) |
| :---: | --- | --- | :---: | --- |
| `UAT-U1` | *risolkuyyyy* | Cukup wajar, bersedia mencoba jika contoh hasil sesuai | Rp20.000 *(preferensi harga hemat)* | Bersedia jika nominal kecil (≤ Rp50.000) |
| `UAT-U2` | *gorengan* | Cukup wajar, bersedia mencoba jika contoh hasil sesuai | — | Bersedia |
| `UAT-U3` | *minuman* | Sangat terjangkau dan bersedia membayar | — | Bersedia jika nominal kecil (≤ Rp50.000) |
| `UAT-U4` – `UAT-U5` | *[Menunggu +2 UMKM]* | *[Belum diisi]* | — | *[Belum diisi]* |

### 4.3 Evaluasi Terhadap Target `PLAN-06` (`TC-06`)

| Indikator Target (`PLAN-06`) | Target | Hasil Aktual (7 Eksternal per 29/12/2026) | Status |
| --- | :---: | :---: | :---: |
| Persentase responden menyelesaikan tugas utama secara mandiri (≥3/4 tugas) | ≥ 80% (≥ 8/10) | **71,4% (5/7 eksternal)** *(75,0% pada 8 total form)* — 2 responden awal butuh bantuan → **panduan transaksi & stepper 5 tahap sudah ditambahkan (`f9dd743`)** | **IN PROGRESS (Tindak Lanjut Selesai, Menunggu +3 Responden)** |
| Rata-rata skor kepuasan UAT (skala 1–5) | ≥ 4,0 / 5,0 | **4,66 / 5,0** *(4,70 pada 8 total form)* | **PASS (Melampaui Target)** |
| UMKM menyatakan paket harga mikro Rp35.000–Rp150.000 wajar & bersedia bayar/coba (Asumsi A2) | ≥ 4/5 UMKM | **3/3 UMKM aktual (100%)** menyatakan sangat terjangkau/cukup wajar (0% terlalu mahal) & **3/3 (100%)** bersedia DP 50% (2/3 dengan preferensi nominal ≤ Rp50rb) | **PROVISIONAL PASS (3/3 UMKM — Menunggu +2 UMKM untuk 5/5)** |

*Versi tabel siap olah (Excel/Google Sheets) tersedia di [10_INSTRUMEN_UAT_PENGGUNA.csv](./10_INSTRUMEN_UAT_PENGGUNA.csv).*
