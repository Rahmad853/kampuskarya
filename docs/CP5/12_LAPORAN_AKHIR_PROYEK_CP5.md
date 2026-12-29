# LAPORAN AKHIR PROYEK — KAMPUSKARYA
## Mata Kuliah Manajemen Proyek Sistem Informasi (MPSI) — *Project Venture Challenge*

| Informasi Proyek | Rincian |
| --- | --- |
| **Nama Proyek** | KampusKarya — Digital Service Marketplace Mahasiswa & UMKM |
| **Kelompok** | Kelompok MPSI Grup A — Jurusan Sistem Informasi, FST UIN Alauddin Makassar |
| **Pemilik Proyek / Dosen Pengampu** | Reza Maulana, S.Kom., M.T. |
| **Manajer Proyek** | Abd. Rahmad (`60900125005`) |
| **Tim Pelaksana** | Rahmat Ubaidillah (`60900125020`, System Analyst), Sabda Makkatutu (`60900125019`, UI/UX & User Researcher), Rahmat Nur (`60900123007`, Developer), Muh. Nur Fadillah (`60900125017`, QA & Administrator/Dokumentator) |
| **Nomor Surat Tugas** | `001/ST-MPSI/FST-UINAM/XII/2026` |
| **Periode Proyek** | 2 Desember 2026 – 15 Januari 2027 (45 Hari Kalender) |
| **URL Produk Live** | `https://kampuskarya.vercel.app/` |
| **Repositori Kode** | `https://github.com/Rahmad853/kampuskarya` (cabang `main`, rilis produksi `f9dd743`) |
| **Folder Drive CP 5** | `https://drive.google.com/drive/folders/1jFJn2RRRBarMD6ybp0xUsm8vD8lGUWaj` |
| **Workspace Notion** | `https://app.notion.com/p/PVC-Project-Venture-Challenge-Workspace-Kelompok-42f4e4432b8d811ea585fe21237837ef` |
| **Tanggal Penyusunan Laporan** | 29 Desember 2026 (Checkpoint 5 — Development, Testing, UAT & Iterasi Pasca-UAT) |

---

## Ringkasan Eksekutif

**KampusKarya** adalah aplikasi web marketplace jasa digital responsif yang menghubungkan pelaku UMKM yang membutuhkan layanan desain, promosi, dan digitalisasi terjangkau dengan mahasiswa berketerampilan digital yang membutuhkan pengalaman proyek nyata, portofolio, dan penghasilan tambahan.

Proyek ini dilaksanakan melalui lima tahapan terstruktur mulai dari identifikasi masalah (**CP 1**), validasi pelanggan melalui 10 wawancara tatap muka (**CP 2**), perancangan model bisnis & WBS (**CP 3**), penyusunan *Project Management Plan* mencakup 10 *Knowledge Areas* (**CP 4**), hingga realisasi pengembangan MVP produksi, pengujian berlapis, perbaikan UX, analisis kelayakan bisnis, dan persiapan Pitch Deck (**CP 5**).

Hingga **27 Desember 2026**, aplikasi web **KampusKarya telah aktif di produksi** (`https://kampuskarya.vercel.app/`) dengan **47 rute halaman**, **19 Server API terproteksi**, **20 koleksi Cloud Firestore**, pemisahan penyimpanan publik/privat via **Vercel Blob**, kepatuhan privasi draf **UU PDP**, serta **mesin komisi berbasis keberhasilan**. Seluruh pengujian otomatis (`typecheck`, `34/34` unit/integration tests, `next build`), 3 suite keamanan **Firebase Emulator** (`17/17` upload security, `12/12` rules hardening, dan commission emulator), serta 3 pass pengujian live E2E + *retesting* perbaikan `97eddbe` telah **LULUS 100%**. Biaya aktual proyek tetap terkendali dalam baseline **Rp650.000** (infrastruktur cloud *free tier* Rp0).

---

## Bab 1 — Inisiasi Proyek & Perumusan Masalah (CP 1)

### 1.1 Pemilihan Masalah Potensial
Melalui rapat kick-off (`CTRL-06 MOM 1`, 3 Desember 2026 di Gedung E R. E.206 FST UIN Alauddin Makassar), tim membandingkan 3 kandidat masalah menggunakan bobot Urgensi (40%), Dampak (30%), dan Kelayakan Teknologi (30%):

| Kandidat Masalah | Urgensi | Dampak | Kelayakan | Skor Total | Keputusan |
| --- | :---: | :---: | :---: | :---: | :---: |
| **KampusKarya** (UMKM sulit dapat bantuan digital & mahasiswa sulit dapat proyek) | 5 | 5 | 4 | **4,7** | **Dipilih** |
| Pencari anggota tim lomba/proyek mahasiswa | 4 | 3 | 4 | 3,7 | Cadangan |
| Pencatatan penjualan & stok manual UMKM | 3 | 4 | 3 | 3,3 | Ditunda |

### 1.2 Problem Statement & Target Kinerja
- **Kondisi Awal:** UMKM kuliner di kantin kampus membutuhkan waktu **7–14 hari** untuk mencari tenaga bantuan desain/digital dan mengalami **3–5 kebutuhan digital tertunda setiap bulan**. Di sisi lain, mahasiswa berketerampilan digital rata-rata hanya memperoleh **0–1 proyek berbayar per semester** karena terbatasnya relasi serta tidak adanya mekanisme verifikasi dan kepastian pembayaran.
- **Target Solusi:** Memangkas waktu pencarian bantuan UMKM menjadi **1–2 hari** (penurunan ≥20%), menekan kebutuhan tertunda menjadi **0–1 kebutuhan/bulan**, dan mendorong mahasiswa menyelesaikan minimal **1 proyek pada periode uji coba** (target jangka menengah 3–5 proyek/semester).

---

## Bab 2 — Validasi Pelanggan & Penyesuaian Solusi (CP 2)

### 2.1 Pelaksanaan 10 Wawancara Tatap Muka
Tim melaksanakan 10 wawancara tatap muka langsung di lingkungan kantin UIN Alauddin Makassar (**R01–R05**: pelaku UMKM warung makan kantin; **R06–R10**: mahasiswa aktif), lengkap dengan 10 dokumentasi foto di folder Drive `Bukti Wawancara`.

### 2.2 Temuan Utama & Pengujian 6 Asumsi
| Kode | Asumsi yang Diuji | Hasil | Status | Ringkasan Bukti |
| :---: | --- | :---: | :---: | --- |
| **A1** | UMKM berulang kali butuh bantuan digital | 4/5 | **Terbukti** | R01–R04 butuh desain menu, poster promo, & katalog nasi kotak |
| **A2** | UMKM mau mengeluarkan biaya nyata | 3/5 | **Belum Konklusif** | R01, R02, R04 pernah bayar Rp50rb–Rp250rb; R03 & R05 belum pernah bayar |
| **A3** | Cara UMKM saat ini belum memadai | 4/5 | **Terbukti** | Edit mandiri di HP seadanya, percetakan ribet ubah harga, kerabat jarang sempat |
| **A4** | Mahasiswa kesulitan dapat proyek nyata | 4/5 | **Terbukti** | R06–R09 kalah rating di platform freelance besar & terbatas relasi teman |
| **A5** | Mahasiswa punya skill & waktu luang | 4/5 | **Terbukti** | R06–R09 terampil desain/web/video dengan waktu luang 5–8 jam/minggu |
| **A6** | Kepercayaan mutu & pembayaran menghambat | 8/10 | **Terbukti** | UMKM takut hasil tak sesuai; mahasiswa takut revisi tanpa batas & gagal bayar |

### 2.3 Persona & Keputusan Iterasi Ringan (`CRF-001`)
Dari temuan wawancara disusun 2 persona utama: **Pak Hendra** (38 th, pemilik warung makan kantin) dan **Fajar Pratama** (20 th, mahasiswa SI sem 3–5). Pada rapat evaluasi (`CTRL-06 MOM 2`, 8 Desember 2026) dan `CRF-001`, tim menetapkan keputusan **Disesuaikan (Iterasi Ringan)**: memfokuskan MVP pada paket jasa mikro harga tetap **Rp35.000–Rp150.000**, formulir brief kerja standar dengan batas revisi terukur, pembayaran DP bertahap terverifikasi Admin, ulasan asli, serta validasi ulang harga wajar UMKM (A2) pada tahap pengujian pengguna.

---

## Bab 3 — Perencanaan Manajemen Proyek & Pengendalian Perubahan (CP 3–4)

Seluruh perencanaan diintegrasikan dalam `PLAN-06` (v1.0, 20 Desember 2026) mencakup **10 Knowledge Areas**:
1. **WBS (`PLAN-01`) & Jadwal (`PLAN-03`):** 5 fase utama (`1.0 Inisiasi`, `2.0 Validasi & Model Bisnis`, `3.0 Perencanaan CP 4`, `4.0 Desain & Pengembangan MVP`, `5.0 Pengujian, UAT & Penutupan`) selama **45 hari kalender** (2 Des 2026 – 15 Jan 2027, 634 jam-orang).
2. **Anggaran (`PLAN-04`):** Baseline **Rp650.000** (operasional 5 fase Rp600.000 + cadangan risiko ~8% Rp50.000; biaya SDM Rp0).
3. **Komunikasi (`PLAN-05`) & RACI:** Rapat tim rutin 2x/minggu (Selasa & Jumat), evaluasi Pemilik Proyek setiap checkpoint, papan Kanban Notion, dan pengarsipan terpusat di Google Drive.
4. **Pengendalian Perubahan (`CTRL-04`/`CTRL-05`):**
   - **`CRF-001` (08/12/2026):** Penambahan paket mikro harga tetap, brief + batas revisi, dan validasi lanjutan A2.
   - **`CRF-002` (27/12/2026):** Evolusi terkendali pada rilis MVP produksi mencakup ekspansi kesiapan nasional (38 provinsi, dengan pilot tetap di UINAM), verifikasi KTM privat tanpa menyimpan/menampilkan NIM (kepatuhan draf UU PDP), pemisahan penyimpanan publik/privat via Vercel Blob, autentikasi Google Sign-In + verifikasi email wajib, serta mesin komisi berbasis keberhasilan (*success-based fee*).

---

## Bab 4 — Realisasi Pengembangan Produk MVP (CP 5)

Aplikasi web **KampusKarya** telah dikembangkan dan di-deploy pada produksi live di **`https://kampuskarya.vercel.app/`** (detail arsitektur lengkap pada [00_DOKUMENTASI_PENGEMBANGAN.md](./00_DOKUMENTASI_PENGEMBANGAN.md)):

- **Teknologi:** Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript `5.9.3`, Tailwind CSS `4.3.5`, Zod `4.6.7`, Firebase Auth & Cloud Firestore (`kampuskarya-mvp-853`), Vercel Blob (Public & Private store terpisah), GitHub CI/CD → Vercel Production.
- **Cakupan Sistem Terbangun:** **47 rute halaman** (15 publik & legal + 10 Dashboard UMKM + 11 Dashboard Mahasiswa + 11 Dashboard Admin), **19 Server API routes**, **20 koleksi Firestore**, dan **state machine 10 status pesanan**.
- **Fitur Utama Terverifikasi:**
  1. Katalog nasional (filter kategori, 38 provinsi, harga, verifikasi) dengan integritas rating nyata (tanpa rating palsu).
  2. Registrasi/Login (Email + Verifikasi Email + Google Sign-In) & persetujuan Syarat/Privasi UU PDP.
  3. Verifikasi KTM privat oleh Admin (gerbang wajib sebelum mahasiswa menerbitkan layanan) + penguncian identitas (`fullName`/`university`).
  4. Formulir Brief Kerja Standar 12 field & batas revisi terukur (`0–5` kali, tanpa revisi tak terbatas).
  5. Pembayaran DP Bertahap (Verifikasi Manual Admin), pengiriman hasil kerja berversi privat, dan ulasan 1–5 bintang (1x per pesanan selesai).
  6. Mesin Komisi Transaksi berbasis keberhasilan (0% beban tambahan UMKM, fleksibel global/kategori/layanan, default 0% nonaktif saat pilot).
  7. Keamanan berlapis: 827 baris `firestore.rules`, 213 baris `storage.rules`, validasi *magic bytes*, pemisahan Private Blob *fail-closed*, HTTP security headers, dan rate limiting.

---

## Bab 5 — Hasil Pengujian, Perbaikan, & Kesiapan UAT (CP 5)

Detail hasil pengujian tercatat pada [04_HASIL_PENGUJIAN.md](./04_HASIL_PENGUJIAN.md), [07_LOG_TEMUAN_DAN_PERBAIKAN.md](./07_LOG_TEMUAN_DAN_PERBAIKAN.md), dan [08_HASIL_PENGUJIAN_ULANG.md](./08_HASIL_PENGUJIAN_ULANG.md):

1. **Pengujian Otomatis & Build:** `npm run typecheck` **PASS**, `npm test` **34/34 PASS**, `npm run build` **PASS** (66 rute, 0 error).
2. **Pengujian Keamanan Firebase Emulator (JDK 25):**
   - `test-upload-security-emulator.ts`: **17/17 PASS** (otentikasi, IDOR, magic bytes, batas ukuran, KTM privat, Storage Rules).
   - `test-rules-hardening-emulator.ts`: **12/12 PASS** (blokir tulis langsung transaksi/notifikasi/riwayat, kunci identitas verified, wajib consent & `email_verified`).
   - `test-commission-emulator.ts`: **ALL PASS** (migrasi backfill, komisi server-side, refund adjustment).
3. **Pengujian Live Production E2E (`https://kampuskarya.vercel.app/`):**
   - 3 pass penuh menggunakan 2 akun uji (`qa.mahasiswa.cp5@kampuskarya.test` & `qa.umkm.cp5@kampuskarya.test`) membuktikan alur nyata: upload portofolio & layanan (`YpGJhcjOcyXg3LsG1GQM`) → pesan dengan brief 12 field (`KK-202612-B3Q8V`, `HTTP 201`) → terima pesanan (`HTTP 200`) → unggah bukti DP ke Private Blob (`HTTP 200`/`201`) → persetujuan DP → unggah hasil v1 (`HTTP 201`) → revisi 1/1 (`HTTP 201`) → unggah revisi v2 (`HTTP 201`) → blokir `"Batas Revisi Paket Habis"` → konfirmasi selesai (`HTTP 200`, pendapatan bersih Rp45.000) → ulasan 5 bintang (`HTTP 201`) & rating **`5.0 (1)`** tampil otomatis di katalog & beranda.
   - Uji keamanan live: unggah `.svg` ditolak langsung, akses lintas peran ditolak `"Akses Ditolak"`, akses file privat tanpa login (`GET /api/files/...`) ditolak **`HTTP 401`**, dan responsivitas mobile `375x812` bersih (`0` overflow).
4. **Perbaikan Nyata & Retesting (2 Iterasi Terverifikasi):**
   - **Iterasi #1 — Commit `97eddbe` (`dpl_GjEHw1LKquhqJLMeF8ZmmgGS6Z4Q`, 27 Des 2026):** Menindaklanjuti audit live (`FIND-01` s/d `FIND-04`), merapikan 24 file UI menjadi label produksi **"Pembayaran DP Bertahap (Verifikasi Manual Admin)"**, mengunci tombol contoh bukti khusus Mode DEMO, dan menyelaraskan dokumentasi — lulus *retesting*.
   - **Iterasi #2 — Pasca-UAT Pengguna, Commit `f9dd743` (`dpl_FXTh4g1WhrQftEnwxa9v2kSs3uku`, 29 Des 2026):** Menindaklanjuti kritik nyata 2 responden UMKM UAT (`UAT-FB-01` soal tampilan UI/UX & `UAT-FB-02` soal kejelasan transaksi), tim meningkatkan visual Hero Beranda, banner gradasi & **9 pil filter cepat 1-ketuk** di `/katalog`, desain `ServiceCard` baru, serta menambahkan **`TransactionGuideCard` (4 Langkah)** dan **`OrderProgressStepper` (5 Tahap + kotak "Langkah Anda Selanjutnya")** di halaman layanan, brief, dan detail pesanan. Seluruh tes regresi (`typecheck`, `34/34` unit test, `66` rute build) dan uji live desktop/mobile `375x812` **LULUS 100%**.
5. **Hasil Pengujian Calon Pengguna (UAT Gelombang 1 — 28–29 Desember 2026):**
   - Melalui [Google Form UAT 16 pertanyaan](https://docs.google.com/forms/d/e/1FAIpQLSdA8Tfi9eXH9AhYtFH9MGdSMqnfcGloBYoD1EIyTifB-1SCUQ/viewform) (memakai 10 akun uji pinjaman & 5 layanan mikro aktif di `/katalog`), terkumpul **8 jawaban aktual**, terdiri atas **7 responden eksternal independen (3 UMKM + 4 Mahasiswa)** dan 1 uji internal tim yang dipisahkan demi objektivitas (detail pada [10_INSTRUMEN_UAT_PENGGUNA.md](./10_INSTRUMEN_UAT_PENGGUNA.md)).
   - **Rata-rata skor kepuasan UAT (Q1–Q5):** **`4,66 / 5,0`** pada 7 responden eksternal (`4,70 / 5,0` pada 8 total form) — **melampaui target `PLAN-06` (`≥ 4,0`)**.
   - **Validasi Ulang Harga Wajar UMKM (Asumsi A2):** **3 dari 3 UMKM (`100%`)** menyatakan paket Rp35.000–Rp150.000 **sangat terjangkau / cukup wajar & bersedia mencoba** (0% terlalu mahal), dan **3/3 UMKM (`100%`) bersedia DP 50%** (2/3 untuk nominal `≤ Rp50.000`).
   - **Keberhasilan Tugas Mandiri (≥3/4 tugas):** **5/7 eksternal (`71,4%`)**; temuan 2 responden yang sempat butuh bantuan langsung dijawab oleh panduan transaksi & stepper pada commit `f9dd743`. Tim menjadwalkan **+2 UMKM & +1 Mahasiswa eksternal** untuk melengkapi 10/10 responden penuh sebelum Demo Day.

---

## Bab 6 — Ringkasan Analisis Biaya, Pendapatan, & Kelayakan Bisnis

Detail perhitungan lengkap tersedia pada [09_ANALISIS_BIAYA_DAN_KELAYAKAN.md](./09_ANALISIS_BIAYA_DAN_KELAYAKAN.md):

- **Biaya Proyek MVP Akademik:** **Rp650.000** (infrastruktur Vercel Hobby, Firebase Spark, Vercel Blob, GitHub, Figma = **Rp0**).
- **Struktur Komersial Pasca-MVP (Tarif Vendor 2025–2026):** Investasi awal `Rp3.000.000`; Fixed Cost (`FC`) `Rp750.000/bulan` (Vercel Pro Rp320rb, Firebase Blaze Rp105rb, domain `.id` Rp25rb, ops/promosi Rp300rb); Variable Cost (`VC`) `Rp1.000/transaksi` (acuan Midtrans QRIS 0,7%).
- **Unit Economics & BEP:** Dengan `AOV = Rp85.000` dan komisi `10%` (`Rp8.500`, `CM = Rp7.500/trx`), titik impas tercapai pada **30 transaksi/bulan (Fase Pilot)** atau **100 transaksi/bulan (Fase Komersial)**.
- **Proyeksi Tahun 1 (Skenario Moderat — 150 trx/bln):** GMV `Rp153.000.000`, Pendapatan Kotor `Rp15.300.000`, Laba Bersih Operasional `Rp4.500.000`, **ROI Tahun 1 = +50%**, *Payback Period* di **Bulan ke-11**.
- **Kesimpulan Kelayakan:** **Layak secara teknis** untuk uji coba terbatas (*Closed Beta*) dan **Layak Bersyarat secara komersial** dengan syarat penutupan validasi A2 pada UAT lapangan, pencapaian >50 trx/bln di klaster pilot kampus, dan integrasi *payment gateway* QRIS sebelum monetisasi penuh.

---

## Bab 7 — Penutup, *Lessons Learned*, & Tautan Luaran

### 7.1 Pelajaran Utama (*Lessons Learned*)
1. **Validasi lebih awal mencegah pemborosan fitur:** Temuan Asumsi A2 (3/5) di CP 2 langsung mengarahkan tim pada paket mikro Rp35rb–Rp150rb yang lebih mudah diadopsi UMKM.
2. **Keamanan & privasi harus dirancang sejak MVP:** Memisahkan penyimpanan publik/privat (Vercel Blob) dan tidak mengekspos NIM mahasiswa membuat aplikasi selaras dengan prinsip UU PDP tanpa memperlambat jadwal rilis.
3. **Pengujian langsung pada produksi mengungkap isu UX nyata:** Katalog kosong pasca-pembersihan demo (`FIND-01`) dan banner peringatan simulasi yang terlalu mencolok (`FIND-02`) langsung terdeteksi dan diperbaiki sebelum Demo Day.

### 7.2 Inventaris Seluruh Luaran Checkpoint 5
1. **MVP Live:** `https://kampuskarya.vercel.app/` (rilis produksi `97eddbe`, database bersih siap UAT)
2. **Dokumentasi Pengembangan:** `docs/CP5/00_DOKUMENTASI_PENGEMBANGAN.md` & `01_AUDIT_KONDISI_SISTEM.md` (Google Drive CP 5: Dokumen #2)
3. **Pengujian, Perbaikan, Retesting & UAT Kit:** `02_RENCANA_PENGUJIAN.md`, `03_SKENARIO_UJI_FUNGSIONAL.md`, `04_HASIL_PENGUJIAN.md/.csv`, `05_FORM_EVALUASI_AHLI.md/.csv`, `06_REKAP_EVALUASI_AHLI.md`, `07_LOG_TEMUAN_DAN_PERBAIKAN.md`, `08_HASIL_PENGUJIAN_ULANG.md`, `10_INSTRUMEN_UAT_PENGGUNA.md/.csv`, 4 bukti screenshot di `docs/CP5/evidence/`, serta **Google Form UAT & Validasi Harga A2** (`https://docs.google.com/forms/d/e/1FAIpQLSdA8Tfi9eXH9AhYtFH9MGdSMqnfcGloBYoD1EIyTifB-1SCUQ/viewform`) (Google Drive CP 5: Dokumen #3 & #4)
4. **Analisis Kelayakan Bisnis:** `docs/CP5/09_ANALISIS_BIAYA_DAN_KELAYAKAN.md` (Google Drive CP 5: Dokumen #5)
5. **Pitch Deck Final & Skrip Demo Day:** Google Slides `Pitch Deck Final — KampusKarya (Kelompok MPSI Grup A)` (`https://docs.google.com/presentation/d/1BZA7g8nQl543vmEOhUdBg7wKdqdJnk9Jqo30zBqV4Mw/edit`), `11_PITCH_DECK_OUTLINE_DAN_SCRIPT.md`, & `14_SKRIP_DEMO_DAY_DAN_QA_DOSEN.md`
6. **Laporan Akhir & 11 File `.docx` Template Resmi MPSI:** `12_LAPORAN_AKHIR_PROYEK_CP5.md` (Dokumen #1 CP 5), `13_DOKUMEN_KONTROL_DAN_PENUTUPAN_MPSI.md`, serta 11 file `.docx` resmi (`CTRL-01` s/d `CTRL-06`, `PEDOMAN HASIL KERJA`, `CLOS-01` s/d `CLOS-04`) di `docs/CP5/template-mpsi/` dan subfolder Drive `Lampiran Template MPSI (CTRL & CLOS)` (`https://drive.google.com/drive/folders/1TJHlFHV-2utcVYM4Q-6i1e_te3Jz35t-`)
7. **Manajemen Proyek Notion:** [Workspace Kelompok PVC](https://app.notion.com/p/PVC-Project-Venture-Challenge-Workspace-Kelompok-42f4e4432b8d811ea585fe21237837ef), [WBS – Work Breakdown Structure](https://app.notion.com/p/42f4e4432b8d813eacb2f352c5e0082d), dan [Task Management – Project Work Board](https://app.notion.com/p/42f4e4432b8d814bbbaffda20f47b159)
