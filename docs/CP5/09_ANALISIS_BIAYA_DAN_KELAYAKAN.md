# 09 — Analisis Biaya, Pendapatan, dan Kelayakan Bisnis — KampusKarya

| Atribut | Keterangan |
| --- | --- |
| **Nama Proyek** | KampusKarya — Digital Service Marketplace Mahasiswa & UMKM |
| **Penyusun** | Kelompok MPSI Grup A, Jurusan Sistem Informasi, UIN Alauddin Makassar |
| **Tanggal Pembaruan** | 27 Desember 2026 |
| **Dasar Data** | 1) Biaya aktual proyek akademik mengacu `PLAN-04 RAB` & `CTRL-03`<br>2) Tarif infrastruktur & payment gateway berdasarkan tarif resmi penyedia (2025–2026, kurs acuan `1 USD = Rp16.000`)<br>3) Data makro pasar dari Kemenkop UKM / BPS & PDDikti Kemdiktisaintek |

> **Prinsip Transparansi Data:** Dokumen ini memisahkan secara tegas antara **(A) Biaya Aktual Proyek Akademik MVP** yang sudah tercatat pada semester berjalan dengan **(B) Proyeksi Keuangan Operasional Komersial 12 Bulan** sebagai analisis kelayakan bisnis pasca-MVP. Saat ini pada tahap MVP, tarif komisi di sistem disetel default **`0%` (nonaktif)** dan pembayaran DP dilakukan via verifikasi manual Admin tanpa *payment gateway* otomatis.

---

## 1. Struktur Biaya

### 1.1 Biaya Aktual Pengembangan MVP (Tahap Proyek Akademik — Mengacu `PLAN-04 RAB`)

| No | Fase / Komponen Biaya | Penyedia / Sumber | Anggaran `PLAN-04` (Rp) | Status Saat Ini |
| :---: | --- | --- | ---: | --- |
| 1 | Fase 1.0 Inisiasi Proyek (CP 1) | Internal Tim (5 mahasiswa, 70 jam-orang) | `0` | Selesai |
| 2 | Fase 2.1 Validasi Pelanggan CP 2 (Transportasi & Konsumsi 10 Wawancara) | Kas Tim | `100.000` | Terealisasi (`CTRL-03`) |
| 3 | Fase 2.2 Model Bisnis & Project Charter CP 3 (ATK & Cetak) | Kas Tim | `50.000` | Berjalan / Alokasi CP 3 |
| 4 | Fase 3.0 Perencanaan Manajemen Proyek CP 4 (ATK, Cetak & Review) | Kas Tim | `50.000` | Selesai (`PLAN-01..06`) |
| 5 | Fase 4.1 Desain UI/UX & Validasi Harga A2 | Figma Starter (Gratis) + Lapangan | `75.000` | Alokasi Validasi A2 |
| 6 | Fase 4.2 Implementasi Web MVP (Kuota Internet & Uji Hosting/Cloud) | Vercel Hobby (`Rp0`), Firebase Spark (`Rp0`), Vercel Blob (`Rp0`), GitHub (`Rp0`), Kuota Tim | `150.000` | MVP Live (`kampuskarya.vercel.app`) |
| 7 | Fase 5.1 Pengujian Fungsional & UAT 5 UMKM + 5 Mahasiswa | Kas Tim (Transportasi & Konsumsi UAT) | `100.000` | Alokasi UAT Lapangan |
| 8 | Fase 5.2 Penutupan, Serah Terima & Demo Day MPSI (Cetak Laporan & Materi) | Kas Tim | `75.000` | Alokasi Penutupan |
| 9 | Cadangan Risiko (~8%) | Kas Tim | `50.000` | Cadangan |
| | **Total Baseline Anggaran Proyek MVP (`PLAN-04`)** | *(Biaya tenaga kerja mahasiswa = Rp0; 634 jam-orang)* | **`650.000`** | **Efisien (Cloud Free Tier Rp0)** |

---

### 1.2 Estimasi Biaya Operasional Komersial Pasca-MVP (Tarif Vendor 2025–2026)

Ketika KampusKarya bertransisi dari tahap akademik/pilot ke operasi komersial terbuka (di luar ketentuan non-komersial *free tier*), estimasi struktur biaya adalah:

#### A. Investasi Awal Transisi Komersial (*Initial Setup / Capex* Tahun 1)
| Komponen | Estimasi (Rp) | Keterangan |
| --- | ---: | --- |
| Biaya Pengembangan MVP Akademik (`PLAN-04`) | `650.000` | Realisasi tahap proyek MPSI |
| Registrasi Domain `kampuskarya.id` Tahun Pertama + PPN 11% | `250.000` | Tarif normal registrar resmi PANDI Rp210.000–Rp250.000/thn |
| Integrasi Payment Gateway (Midtrans/Xendit) & Penyesuaian Legal | `1.100.000` | Uji integrasi QRIS/VA & verifikasi dokumen usaha/NIB |
| Kampanye Akuisisi Awal (Kampus & Komunitas UMKM Makassar) | `1.000.000` | Materi promosi fisik kantin/kampus & konten digital awal |
| **Total Investasi Awal (*Initial Investment*)** | **`3.000.000`** | |

#### B. Biaya Tetap Bulanan (*Fixed Cost* / `FC`)
| Komponen | Penyedia & Acuan Tarif Resmi (2025–2026) | Fase Pilot (Rp/bln) | Fase Komersial (Rp/bln) |
| --- | --- | ---: | ---: |
| Hosting Web & Serverless | Vercel Hobby (`Rp0` pilot non-komersial) → Vercel Pro (`USD 20/bln` ≈ `Rp320.000`) | `0` | `320.000` |
| Database, Auth & Storage | Firebase Spark (`Rp0`) → Firebase Blaze (`$0` tetap + *pay-as-you-go* di atas kuota gratis 50rb read/hari & 20rb write/hari + backup) + Vercel Blob | `0` | `105.000` |
| Amortisasi Domain `.id` | Registrar PANDI (~Rp250.000–Rp275.000/thn termasuk PPN) | `25.000` | `25.000` |
| Monitoring & Rate Limit | Upstash Redis + Sentry (Free Tier pada skala awal–menengah) | `0` | `0` |
| Operasional Admin & Promosi Organik | Kuota, moderasi/verifikasi KTM, pemasaran komunitas kampus & UMKM | `225.000` | `300.000` |
| **Total Biaya Tetap Bulanan (`FC`)** | | **`250.000`** | **`750.000`** |

#### C. Biaya Variabel per Transaksi (*Variable Cost* / `VC`)
- **Acuan Tarif Payment Gateway Resmi Indonesia (Midtrans 2025–2026):**
  - **QRIS:** `0,7%` per transaksi sukses (MDR Bank Indonesia) — untuk pesanan Rp85.000 = `Rp595`.
  - **Virtual Account Bank:** `Rp4.000` flat per transaksi (cocok untuk paket bernilai besar ≥ Rp150.000).
- **Asumsi `VC` Rata-Rata (Tahap Komersial):** Dengan 85% transaksi mikro via QRIS (`Rp595`) dan 15% via VA/biaya penanganan (atau biaya VA dibebankan pada opsi metode pembayaran / *mix* konservatif), ditetapkan `VC` konservatif = **`Rp1.000` per transaksi selesai**. (Pada Fase Pilot manual, `VC = Rp0`.)

---

## 2. Model Pendapatan & Unit Economics

1. **Aliran Pendapatan Utama (Sudah Tersedia di Kode — `/dashboard/admin/komisi`):**
   - **Komisi Transaksi Berbasis Keberhasilan (*Success-Based Fee*):**
     - **UMKM membayar tepat sesuai harga paket** (Rp0 biaya admin tambahan, Rp0 pajak tambahan).
     - **Komisi hanya dipotong dari penyedia jasa (mahasiswa) saat pesanan selesai (`completed`)**. Pesanan batal/ditolak dikenakan komisi `Rp0`.
     - **Strategi Tarif Bertahap:** `0%` selama uji coba/pilot awal (menarik pengguna pertama), kemudian **`10%`** saat fase komersial aktif (dapat diatur fleksibel per kategori/layanan).
2. **Aliran Pendapatan Tambahan Pasca-MVP (Belum Dimasukkan ke Proyeksi Konservatif):**
   - Paket eksposur katalog (*featured listing*) opsional untuk penyedia berperingkat tinggi.
   - Kerja sama program digitalisasi UMKM bersama Inkubator Bisnis Kampus / Dinas Koperasi & UMKM.

### Perhitungan Unit Economics (Fase Komersial)
| Parameter | Simbol | Nilai Asumsi | Dasar Penetapan |
| --- | :---: | ---: | --- |
| Rata-rata Nilai Pesanan (*Average Order Value*) | `AOV` | **Rp85.000** | Nilai tengah rentang paket mikro tervalidasi CP 2 (`Rp35.000–Rp150.000`) |
| Tarif Komisi Platform | `r` | **10%** | Kompetitif dibanding marketplace freelance umum (15%–20%) |
| Pendapatan Kotor Platform / Transaksi | `AOV × r` | **Rp8.500** | Pendapatan bersih mahasiswa = `Rp76.500` (90%) |
| Biaya Variabel / Transaksi (QRIS & ops) | `VC` | **Rp1.000** | Tarif QRIS Midtrans 0,7% (`Rp595`) + margin konservatif |
| **Margin Kontribusi / Transaksi** | **`CM`** | **Rp7.500** | `Rp8.500 - Rp1.000` (**88,2%** *contribution margin ratio*) |

---

## 3. Analisis Titik Impas (*Break-Even Point* / BEP)

$$BEP_{\text{transaksi/bulan}} = \left\lceil \frac{FC}{CM} \right\rceil$$

| Fase Operasi | Biaya Tetap (`FC`/bln) | Margin Kontribusi (`CM`/trx) | **BEP (Transaksi / Bulan)** | **BEP (GMV / Bulan)** | **BEP (Pendapatan / Bulan)** |
| --- | ---: | ---: | :---: | ---: | ---: |
| **Fase Pilot** *(Free Tier + Domain `.id`, verifikasi manual)* | Rp250.000 | Rp8.500 *(komisi 10%, VC Rp0)* | **30 transaksi** | Rp2.550.000 | Rp255.000 |
| **Fase Komersial Penuh** *(Vercel Pro + Blaze + Payment Gateway)* | Rp750.000 | Rp7.500 *(komisi 10%, VC Rp1.000)* | **100 transaksi** | Rp8.500.000 | Rp850.000 |

**Uji Sensitivitas Tarif Komisi pada Fase Komersial (`FC = Rp750.000/bln`, `AOV = Rp85.000`, `VC = Rp1.000`):**
- Jika komisi **`5%`** (`Rp4.250` → `CM = Rp3.250`): BEP = **231 transaksi/bulan**
- Jika komisi **`8%`** (`Rp6.800` → `CM = Rp5.800`): BEP = **130 transaksi/bulan**
- Jika komisi **`10%`** (`Rp8.500` → `CM = Rp7.500`): BEP = **100 transaksi/bulan** *(titik paling seimbang bagi mahasiswa & platform)*

---

## 4. Proyeksi Keuangan 12 Bulan (3 Skenario)

Asumsi dasar: `AOV = Rp85.000`, komisi `10%`, `VC = Rp1.000/trx`, Investasi Awal = `Rp3.000.000`.

| Indikator (Tahun ke-1 / 12 Bulan) | Skenario Konservatif *(1 Kampus Lambat)* | Skenario Moderat *(Target Utama — 2–3 Kampus)* | Skenario Optimis *(Ekspansi 5+ Kampus)* |
| --- | ---: | ---: | ---: |
| Rata-rata Transaksi Selesai / Bulan | 80 trx/bln | **150 trx/bln** *(tumbuh 40 → 260)* | 300 trx/bln |
| Total Transaksi Selesai (12 Bulan) | 960 trx | **1.800 trx** | 3.600 trx |
| Total Nilai Transaksi (*GMV*) | Rp81.600.000 | **Rp153.000.000** | Rp306.000.000 |
| **Pendapatan Kotor Platform (10%)** | **Rp8.160.000** | **Rp15.300.000** | **Rp30.600.000** |
| Total Biaya Variabel (`VC`) | (Rp960.000) | **(Rp1.800.000)** | (Rp3.600.000) |
| Total Biaya Tetap Operasional (`FC` 12 bln) | (Rp9.000.000) | **(Rp9.000.000)** | (Rp12.000.000)* |
| **Laba / (Rugi) Bersih Operasional Tahun 1** | **(Rp1.800.000)** | **Rp4.500.000** | **Rp15.000.000** |
| Saldo Bersih Setelah Investasi Awal (Rp3 jt) | (Rp4.800.000) | **+Rp1.500.000** | +Rp12.000.000 |
| **ROI Tahun 1** *(Laba Bersih - Investasi) / Investasi* | -160% *(Rugi)* | **+50%** | **+400%** |
| **Estimasi *Payback Period*** | > 12 bulan *(perlu mode pilot)* | **Bulan ke-11 *(ramp-up)*** | **± Bulan ke-5** |

*\*Pada skenario Optimis, `FC` dinaikkan menjadi Rp1.000.000/bulan untuk menampung peningkatan trafik Firebase Blaze, penyimpanan Blob, dan operasional moderasi.*

### Ringkasan Arus Kas Kumulatif — Skenario Moderat (12 Bulan)
| Periode | Trx/bln | Pendapatan (Rp) | Biaya (`FC+VC`) (Rp) | Arus Kas Bersih (Rp) | Kumulatif vs Investasi -Rp3 jt |
| --- | :---: | ---: | ---: | ---: | ---: |
| Kuartal 1 (Bln 1–3, rata2 60 trx/bln) | 60 | 1.530.000 | 2.430.000 | -900.000 | -3.900.000 |
| Kuartal 2 (Bln 4–6, rata2 120 trx/bln) | 120 | 3.060.000 | 2.610.000 | +450.000 | -3.450.000 |
| Kuartal 3 (Bln 7–9, rata2 180 trx/bln) | 180 | 4.590.000 | 2.790.000 | +1.800.000 | -1.650.000 |
| Kuartal 4 (Bln 10–12, rata2 240 trx/bln) | 240 | 6.120.000 | 2.970.000 | +3.150.000 | **+1.500.000** *(balik modal di Bln 11 / operasional positif sejak Bln 4)* |
| **Total Tahun 1** | **150** | **15.300.000** | **10.800.000** | **+4.500.000** | **+Rp1.500.000** |

---

## 5. Ukuran Pasar (TAM – SAM – SOM)

Berdasarkan data resmi nasional (Kemenkop UKM / BPS & PDDikti Kemdiktisaintek):
- **TAM (*Total Addressable Market*):** ~**59–65 juta unit UMKM** Indonesia (30,2 juta unit non-pertanian terverifikasi SIDT-UMKM) dan **~10,75 juta mahasiswa aktif** di seluruh Indonesia (termasuk 8,2–8,5 juta mahasiswa S1).
- **SAM (*Serviceable Available Market*):** UMKM mikro-kecil sektor kuliner, ritel, fashion, dan jasa lokal yang aktif menggunakan WhatsApp/media sosial di kawasan perguruan tinggi kota-kota besar Indonesia, serta mahasiswa jurusan IT, DKV, Komunikasi, dan Ekonomi yang aktif berkarya digital.
- **SOM (*Serviceable Obtainable Market* — Tahun 1):** Klaster kampus **UIN Alauddin Makassar (Samata) dan 2–3 perguruan tinggi sekitar Makassar/Sulawesi Selatan** — target realistis **150–300 UMKM aktif** dan **50–100 mahasiswa penyedia jasa terverifikasi** untuk mencapai **150 transaksi selesai/bulan** (Skenario Moderat).

---

## 6. Risiko Bisnis & Strategi Mitigasi

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| **Transaksi di luar platform (*Disintermediation*)** | Hilangnya komisi & perlindungan brief/revisi | Perkuat nilai tambah dalam platform (reputasi/ulasan permanen, brief terstruktur, batas revisi pasti, dan integrasi escrow/payment gateway pasca-MVP). |
| **Sensitivitas harga UMKM (Asumsi A2 / Risiko `R-01`)** | UMKM ragu membayar di muka | Paket mikro mulai `Rp35.000–Rp45.000`, validasi ulang harga wajar pada UAT lapangan, dan nol biaya admin bagi UMKM. |
| **Ketidakseimbangan pasar (*Chicken-and-Egg*)** | Katalog sepi atau pesanan minim | Mulai terkurasi di klaster kampus UINAM Samata sebelum ekspansi lintas kota; onboarding 10–15 mahasiswa awal dengan portofolio nyata. |
| **Beban verifikasi manual Admin** | *Bottleneck* operasional saat transaksi naik | Terapkan SOP `maks. 3×24 jam` selama pilot; integrasikan webhook payment gateway otomatis (Midtrans QRIS) saat melewati 50 transaksi/bulan. |

---

## 7. Kesimpulan Kelayakan Bisnis

1. **Kelayakan Teknis & Operasional:** **LAYAK.** Sistem MVP sudah live di `https://kampuskarya.vercel.app/` dengan biaya infrastruktur awal **Rp0** (Vercel Hobby + Firebase Spark + Vercel Blob) dan biaya total proyek akademik hanya **Rp650.000**, lengkap dengan keamanan upload privat, Firestore Rules ketat, dan mesin komisi yang siap diaktifkan tanpa ubah arsitektur.
2. **Kelayakan Ekonomi & Bisnis:** **LAYAK BERSYARAT (*Conditionally Feasible*).** Dengan struktur biaya ringan (*asset-light*), KampusKarya hanya membutuhkan **30 transaksi/bulan** untuk impas pada fase pilot atau **100 transaksi/bulan** pada fase komersial penuh (komisi 10%, AOV Rp85.000), dengan proyeksi **ROI Tahun 1 sebesar +50%** pada Skenario Moderat. Syarat keberhasilan sebelum ekspansi komersial penuh adalah:
   - Penutupan validasi harga wajar UMKM (Asumsi A2) melalui UAT lapangan (`10_INSTRUMEN_UAT_PENGGUNA.md`),
   - Pencapaian konsisten > 50 transaksi/bulan di klaster kampus percontohan, dan
   - Integrasi *payment gateway* resmi (QRIS/VA) untuk menggantikan verifikasi transfer manual.
