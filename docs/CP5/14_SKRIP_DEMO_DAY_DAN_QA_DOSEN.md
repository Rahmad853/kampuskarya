# 14 — Skrip Presentasi 20 Menit, Skenario Live Demo & Antisipasi Q&A Dosen — KampusKarya (CP 5)

| Atribut | Keterangan |
| --- | --- |
| **Acara** | Final — Pitching & Project Defense Mata Kuliah MPSI (CP 5) |
| **Kelompok** | Kelompok MPSI Grup A — Jurusan Sistem Informasi, FST UIN Alauddin Makassar |
| **Dosen Pengampu / Project Owner** | Reza Maulana, S.Kom., M.T. |
| **Aplikasi Web MVP Live** | https://kampuskarya.vercel.app/ |
| **Pitch Deck Final (12 Slide)** | https://docs.google.com/presentation/d/1BZA7g8nQl543vmEOhUdBg7wKdqdJnk9Jqo30zBqV4Mw/edit |
| **Google Form UAT & Validasi A2** | https://docs.google.com/forms/d/e/1FAIpQLSdA8Tfi9eXH9AhYtFH9MGdSMqnfcGloBYoD1EIyTifB-1SCUQ/viewform |
| **Format Waktu Resmi (20 Menit)** | **7 Menit Pitching (Slide 01–07)** + **5 Menit Live Demo** + **5 Menit Project Defense (Slide 08–12)** + **3 Menit Tanya Jawab** |

---

## 1. Pembagian Peran & Alokasi Waktu 5 Anggota Tim (Tepat 20 Menit)

Sesuai Surat Tugas `001/ST-MPSI/FST-UINAM/XII/2026` (`Total 634 Jam-Orang`), seluruh 5 anggota mendapatkan porsi bicara dan tanggung jawab evaluasi individu yang seimbang:

| Anggota Tim | NIM | Peran Proyek | Bagian Presentasi & Demo Day | Durasi Bicara |
| --- | :---: | --- | --- | :---: |
| **Abd. Rahmad** | `60900125005` | Project Manager (PM) | Pembukaan (**Slide 01**), Kelayakan Bisnis (**Slide 06**), Gambaran MVP & Pengantar Demo (**Slide 07**), 10 Knowledge Areas (**Slide 10 & 11**), Kontribusi Individu & Penutup (**Slide 12**) | `5 mnt 15 dtk` |
| **Rahmat Ubaidillah** | `60900125020` | System Analyst (SA) | Masalah & Persona Dua Sisi (**Slide 02**), Kanvas 9 Blok Business Model Canvas (**Slide 05**) | `2 mnt 15 dtk` |
| **Sabda Makkatutu** | `60900125019` | UI/UX & User Researcher | Lima Jaminan Solusi (**Slide 03**), Hasil Validasi Pengguna CP 2 hingga UAT CP 5 (**Slide 04**) | `2 mnt 05 dtk` |
| **Rahmat Nur** | `60900123007` | Developer | **Operator Live Demo 5 Menit** (`kampuskarya.vercel.app`), Arsitektur & Pengujian Teknis (**Slide 08**) | `30 dtk + 5 mnt Demo` |
| **Muh. Nur Fadillah** | `60900125017` | QA & Dokumentator | Pengujian 94 Skenario (**Slide 08**), Dokumentasi Umpan Balik & 2 Iterasi Perbaikan (**Slide 09**), & *Timekeeper* | `1 mnt 35 dtk` |

---

## 2. Tabel Urutan Waktu & Naskah Bicara 12 Slide

Seluruh naskah di bawah ini juga sudah tertanam langsung di **Speaker Notes Google Slides** (buka **Slideshow → Presenter view**).

### Sesi 1 — Pitching Bisnis & Produk (`00:00 – 07:00` · 7 Menit)

1. **Slide 01 — Sampul & Alur 20 Menit (`00:00 – 00:25` · 25 dtk · Abd. Rahmad):**
   *"Assalamualaikum, selamat pagi/siang Pak Reza dan teman-teman. Kami Kelompok MPSI Grup A mempresentasikan **KampusKarya**—platform web tempat UMKM memesan jasa digital dari mahasiswa terverifikasi dengan harga terjangkau dan aman. Sesi 20 menit ini kami bagi tepat: 7 menit Pitching, 5 menit Demo langsung di `kampuskarya.vercel.app`, 5 menit Project Defense 10 Knowledge Areas & pengujian CP 5, serta 3 menit Tanya Jawab."*

2. **Slide 02 — Masalah & Dua Sisi Pengguna (`00:25 – 01:25` · 60 dtk · Rahmat Ubaidillah):**
   *"Dari wawancara tatap muka dengan 5 UMKM warung makan dan 5 mahasiswa di sekitar UINAM, kami menemukan masalah di kedua sisi: 4 dari 5 UMKM menunggu sampai dua minggu mencari desainer, sedangkan 4 dari 5 mahasiswa punya keahlian namun sepi pesanan berbayar. Hambatan utamanya ada pada kepercayaan (8 dari 10): Pak Hendra takut hasil mengecewakan, sementara Fajar sering kena revisi tanpa batas jelas."*

3. **Slide 03 — Lima Jaminan Solusi KampusKarya (`01:25 – 02:25` · 60 dtk · Sabda Makkatutu):**
   *"KampusKarya menjembatani keduanya lewat lima jaminan: paket harga pasti Rp35 ribu–Rp150 ribu bebas biaya admin UMKM, pemeriksaan Kartu Mahasiswa oleh Admin, formulir pesanan 12 poin dengan batas revisi 0–5 kali, uang muka 50% yang diverifikasi Admin lengkap panduan 4 langkah, serta riwayat file rapi dan ulasan pembeli asli."*

4. **Slide 04 — Hasil Validasi Pengguna CP 2 & UAT CP 5 (`02:25 – 03:30` · 65 dtk · Sabda Makkatutu):**
   *"Validasi pengguna kami jalankan dua tahap. Pada riset awal CP 2, 5 dari 6 dugaan masalah terbukti dan melahirkan paket mikro Rp35rb–Rp150rb. Pada Checkpoint 5, produk nyata diuji langsung oleh 7 pengguna eksternal—3 UMKM dan 4 mahasiswa—dengan skor kepuasan **4,66 dari 5,0**, serta **100% pelaku UMKM** menilai harga paket wajar dan siap membayar DP 50%."*

5. **Slide 05 — Business Model Canvas 9 Blok (`03:30 – 04:45` · 75 dtk · Rahmat Ubaidillah):**
   *"Kesembilan blok Business Model Canvas kami berpusat pada Nilai Utama di tengah: harga pasti bebas biaya admin untuk UMKM dan proyek aman untuk mahasiswa. Kami menjangkau segmen sekitar kampus lewat web, WhatsApp UMKM, dan jaringan himpunan mahasiswa, di atas struktur biaya hemat modal Rp650 ribu dengan pendapatan bagi hasil 10% hanya saat pesanan selesai."*

6. **Slide 06 — Analisis Biaya, Pendapatan & Kelayakan Bisnis (`04:45 – 06:00` · 75 dtk · Abd. Rahmad):**
   *"Berkat Cloud Free Tier Rp0 selama pengembangan, modal MVP terjaga Rp650 ribu dan titik impas komersial cukup 100 pesanan per bulan. Pada skenario moderat 150 pesanan per bulan, pendapatan tahun pertama mencapai Rp15,3 juta dengan keuntungan bersih Rp4,5 juta, ROI +50%, dan balik modal di bulan ke-11—sehingga layak dijalankan sambil menyiapkan QRIS otomatis. Setelah hitungan bisnisnya jelas, sekarang mari kita lihat wujud nyata produk MVP yang siap kita demokan hari ini."*

7. **Slide 07 — Gambaran MVP & Pengantar Live Demo (`06:00 – 07:00` · 60 dtk · Abd. Rahmad):**
   *"Sesuai rencana proyek kami, produk MVP KampusKarya kini sudah aktif penuh di `kampuskarya.vercel.app` mencakup 47 halaman untuk 3 peran pengguna: UMKM, Mahasiswa, dan Admin. Di kiri terlihat katalog terbaru dengan filter kategori sekali klik, sedangkan di kanan adalah rincian paket harga tetap lengkap dengan Panduan Transaksi 4 Langkah hasil perbaikan masukan pengguna—bersih dari teks simulasi. Sekarang kita masuk ke Demonstrasi MVP selama 5 menit: mulai dari mencari dan memfilter katalog, mengisi pesanan 12 poin, hingga melihat verifikasi uang muka Admin dan penunjuk progres 5 tahap. Untuk mendemokan langsung aplikasinya di browser, saya persilakan pengembang kami, Rahmat Nur."*

---

### Sesi 2 — Skenario Live Demo 5 Menit (`07:00 – 12:00` di `https://kampuskarya.vercel.app/`)

| Rentang Waktu | Halaman / Aksi | Poin yang Ditunjukkan ke Dosen |
| :---: | --- | --- |
| `07:00 – 08:15` | **Beranda (`/`) & Katalog (`/katalog`)** | Tunjukkan hero baru pasca-UAT, lalu klik **pil filter kategori sekali klik** (*Desain Grafis* / *Katalog Digital*) dan lencana **Terverifikasi** pada 5 layanan mikro aktif (`Rp35rb–Rp150rb`). |
| `08:15 – 09:30` | **Detail Layanan (`/layanan/[id]`)** | Klik 1 layanan → tunjukkan 3 paket harga tetap, kuota revisi, hitungan DP 50%, serta kartu **Alur Transaksi Aman (4 Langkah)** yang bersih dari teks simulasi. |
| `09:30 – 11:00` | **Dashboard UMKM & Pesanan** | Tunjukkan **Formulir Brief 12 Poin** serta halaman detail pesanan UMKM dengan **Penunjuk Progres 5 Tahap (*Order Progress Stepper*)** & panduan *"Langkah Anda Selanjutnya"*. |
| `11:00 – 12:00` | **Dashboard Mahasiswa / Admin** | Tunjukkan sekilas panel verifikasi KTM/DP atau mesin pengatur komisi di Admin (`/dashboard/admin`) + bukti proteksi dokumen privat (`HTTP 401` tanpa login). Kembali ke **Slide 08**. |

---

### Sesi 3 — Project Defense: Pengujian CP 5, 10 Knowledge Areas & Kontribusi Individu (`12:00 – 17:00` · 5 Menit)

8. **Slide 08 — Pengembangan & Uji Fitur Utama (`12:00 – 13:00` · 60 dtk · Rahmat Nur & Fadillah):**
   *"Masuk ke Project Defense: seluruh fitur utama telah melewati 94 skenario pengujian—34 uji logika harga dan revisi, 29+ uji keamanan basis data dan perlindungan dokumen rahasia sesuai UU PDP, serta 31 uji alur lengkap 3 peran—dan semuanya lulus 100% tanpa bug kritis."*

9. **Slide 09 — Dokumentasi Umpan Balik & Bukti Perbaikan Produk (`13:00 – 14:05` · 65 dtk · Muh. Nur Fadillah):**
   *"Setiap temuan pengujian dan kritik pengguna langsung kami dokumentasikan dan perbaiki. Temuan internal soal label simulasi kami bersihkan di 24 file (`commit 97eddbe`), sedangkan kritik jujur dua pelaku UMKM soal tampilan katalog dan kejelasan transaksi langsung kami jawab lewat pembaruan katalog sekali klik, Panduan 4 Langkah, dan Penunjuk Progres 5 Tahap (`commit f9dd743`) yang lulus uji ulang di laptop dan HP."*

10. **Slide 10 — 10 Knowledge Areas Bagian 1/2 (`14:05 – 15:10` · 65 dtk · Abd. Rahmad):**
    *"Pada lima Knowledge Areas pertama: Integrasi dijaga dari Charter hingga 4 dokumen penutupan; Ruang Lingkup dikunci lewat WBS 5 fase (39 paket kerja); Jadwal 45 hari menghasilkan MVP lebih cepat pada 26 Desember; Biaya tepat Rp650 ribu (0% pembengkakan); dan Mutu dibuktikan dengan 94 pengujian lulus 100%."*

11. **Slide 11 — 10 Knowledge Areas Bagian 2/2 (`15:10 – 16:10` · 60 dtk · Abd. Rahmad):**
    *"Pada lima Knowledge Areas berikutnya: Sumber Daya terukur 634 jam kerja sesuai matriks RACI; Komunikasi terekam di 3 notula MOM serta Notion dan GitHub; Risiko daya bayar UMKM teratasi dengan paket mikro yang disetujui 100% UMKM uji; Pengadaan efisien memakai cloud gratis; dan Stakeholder dilibatkan aktif dari awal hingga UAT."*

12. **Slide 12 — Kontribusi Individu & 6 Luaran CP 5 (`16:10 – 17:00` · 50 dtk · Abd. Rahmad):**
    *"Kelima anggota memiliki kontribusi jam kerja dan luaran individu yang terukur dari total 634 jam, serta seluruh 6 luaran wajib CP 5 dan 19 template resmi MPSI telah lengkap di Google Drive. Terima kasih Pak Reza dan rekan-rekan, kami persilakan sesi Tanya Jawab dan Evaluasi selama 3 menit."*

---

## 3. 10 Pertanyaan Antisipasi Dosen & Kunci Jawaban Berbasis Bukti

| No | Pertanyaan Kemungkinan dari Dosen | Penjawab Utama | Kunci Jawaban Singkat & Akurat |
| :---: | --- | :---: | --- |
| **1** | *Di CP 2 Asumsi A2 hanya 3 dari 5 UMKM yang pernah bayar jasa. Bagaimana hasil uji nyatanya di CP 5?* | Rahmat Ubaidillah / Sabda | Kami mencatatnya sebagai Risiko `R-01`, menurunkan harga ke paket mikro **Rp35rb–Rp150rb** (`CRF-001`, 0% biaya admin UMKM), lalu mengujinya di UAT CP 5: **3 dari 3 UMKM eksternal (100%)** menilai harga terjangkau/wajar (`0%` mahal) dan bersedia DP 50%. |
| **2** | *Apa bedanya KampusKarya dengan Fiverr/Fastwork atau pesan via WhatsApp?* | Sabda Makkatutu | Dibanding Fiverr/Sribu: fokus **paket mikro ramah UMKM** & khusus **mahasiswa terverifikasi KTM**. Dibanding WhatsApp: ada **pesanan standar 12 poin**, **batas revisi terkunci (0–5x)**, **verifikasi DP Admin**, dan **progres 5 tahap**. |
| **3** | *Mengapa pembayaran DP masih verifikasi manual Admin, belum QRIS otomatis?* | Abd. Rahmad / Rahmat Nur | Sesuai strategi *Lean MVP* agar biaya cloud & legalitas tetap **Rp0** di dalam RAB akademik **Rp650.000**. Arsitektur sudah siap diintegrasikan ke **Midtrans QRIS (0,7%)** pada Q2 2027 dan biayanya sudah masuk hitungan *Variable Cost* di Dokumen #5. |
| **4** | *Bagaimana perlindungan data pribadi mahasiswa (KTM) sesuai UU PDP?* | Rahmat Nur | NIM tidak ditampilkan di profil publik (`CRF-002`), nama & kampus dikunci saat verified, foto KTM & bukti DP disimpan di **Vercel Private Blob** lewat `/api/files/[id]` yang menolak akses tanpa login (`HTTP 401`), dijaga **827 baris Firestore Rules**. |
| **5** | *Apa kritik nyata pengguna saat UAT dan apa bukti kalian benar-benar memperbaikinya?* | Muh. Nur Fadillah | Dua UMKM responden UAT mengkritik tampilan katalog awal dan kejelasan tahapan transaksi (`UAT-FB-01` & `UAT-FB-02`). Kami langsung merilis **`commit f9dd743`** di Vercel: redesign Hero & kartu layanan, **9 pil filter kategori 1-ketuk**, **Panduan Transaksi 4 Langkah**, dan **Progress Stepper 5 Tahap**. |
| **6** | *Berapa titik impas (BEP) bisnisnya jika dijalankan komersial setelah kuliah?* | Abd. Rahmad | Biaya tetap komersial Rp750.000/bulan; dengan rata-rata pesanan Rp85.000, komisi 10%, dan biaya variabel QRIS ~Rp1.000, margin bersih Rp7.500/pesanan → **BEP = 100 pesanan/bulan** (fase pilot ringan cukup **30 pesanan/bulan**). |
| **7** | *Bagaimana mencegah mahasiswa dan UMKM transaksi di luar aplikasi (bypass)?* | Rahmat Ubaidillah | UMKM bebas biaya tambahan (**0%**), sehingga tidak lebih murah keluar aplikasi; mahasiswa tetap di dalam aplikasi demi **perlindungan batas revisi**, **jaminan DP 50%**, dan **rekam jejak portofolio terverifikasi**. |
| **8** | *Mengapa web mendukung 38 provinsi padahal rencana awal di sekitar UINAM?* | Abd. Rahmad | Dikendalikan resmi lewat **`CRF-002`** (`CTRL-04` & `CTRL-05`) agar database siap skala nasional tanpa bongkar ulang, sedangkan **target pilot & UAT tetap fokus di klaster UINAM Samata** tanpa menambah biaya/jadwal. |
| **9** | *Berapa responden UAT yang sudah masuk dan bagaimana objektivitas datanya?* | Muh. Nur Fadillah | Sudah masuk **8 jawaban asli Google Form**: kami memisahkan **7 responden eksternal independen** (`3 UMKM + 4 Mahasiswa`, skor **4,66/5,0**) dari 1 entri uji internal tim agar laporan 100% jujur, dan sedang menggenapkan +2 UMKM & +1 Mahasiswa menuju 10/10. |
| **10** | *Apa kontribusi spesifik masing-masing anggota dari total 634 jam-orang?* | Seluruh 5 Anggota | Tercatat di **Slide 12** & `PLAN-02`: Rahmad (PM, 134 jam — PMP 10 KA, Kelayakan, 19 template), Ubaidillah (SA, 126 jam — Masalah, BMC 9 Blok, 20 koleksi data), Sabda (UI/UX, 122 jam — Riset 10 wawancara, UI Katalog & Panduan), Rahmat Nur (Dev, 132 jam — 47 halaman, 19 API, 827 Rules, 2 iterasi fix), Fadillah (QA, 120 jam — 94 uji sistem, Form UAT, Laporan CP 5). |
