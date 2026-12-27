# 13 — Paket Dokumen Kontrol & Penutupan MPSI (Sesuai Template Resmi Root Drive)

Dokumen ini melengkapi seluruh template resmi MPSI yang tersedia di root folder Google Drive `Kelompok MPSI Grup A` (`CTRL-01`, `CTRL-02`, `CTRL-03`, `CTRL-04/05 CRF-002`, `CTRL-06 MOM 3`, `PEDOMAN HASIL KERJA`, dan draf siap pengesahan `CLOS-01` s/d `CLOS-04`).

> **Catatan Pengesahan:** Tanggal pengesahan dan kolom tanda tangan Pemilik Proyek serta status UAT/Demo Day (dijadwalkan Januari 2027) dibiarkan terbuka untuk diisi secara resmi setelah UAT lapangan dan Presentasi Akhir terlaksana.

---

## 1. `CTRL-04` — FORMULIR PERMINTAAN PERUBAHAN (`CRF-002`)

| Atribut | Isian |
| --- | --- |
| **No. Formulir** | `CRF-002` |
| **Nama Proyek** | KampusKarya |
| **Manajer Proyek** | Abd. Rahmad |
| **Bidang** | Sistem Informasi |
| **Nama Pengusul** | Rahmat Nur (Developer) & Abd. Rahmad (Manajer Proyek) |
| **Tanggal** | 27/12/2026 |

**Deskripsi Perubahan yang Diusulkan / Diinginkan:**
Penyesuaian teknis dan lingkup terkendali pada rilis MVP produksi (`https://kampuskarya.vercel.app/`) terhadap baseline awal `PLAN-06`:
1. Perluasan fleksibilitas lokasi sistem menjadi nasional (38 provinsi & lintas perguruan tinggi), dengan tetap mempertahankan klaster UIN Alauddin Makassar (Samata) sebagai lokasi pilot dan UAT perdana.
2. Penggantian verifikasi berbasis NIM menjadi verifikasi foto KTM privat (disimpan di Private Storage, **tanpa menyimpan/menampilkan NIM** di profil publik) serta penguncian identitas `fullName`/`university` demi kepatuhan draf UU PDP (UU No. 27/2022).
3. Pemisahan penyimpanan publik & privat menggunakan **Vercel Blob** (`kampuskarya-uploads` & `kampuskarya-private`) melalui 19 Server API terproteksi, penambahan **Google Sign-In + Verifikasi Email wajib**, serta penambahan **Mesin Komisi Transaksi** (*success-based fee*, default 0% nonaktif saat pilot).
4. Perbaikan UX label pembayaran DP menjadi **"Pembayaran DP Bertahap (Verifikasi Manual Admin)"** (commit `97eddbe`).

**Usul Diterima / Tidak?**
**DITERIMA** — Perubahan meningkatkan keamanan, kepatuhan privasi UU PDP, dan kesiapan model bisnis tanpa menambah biaya operasional (tetap dalam baseline Rp650.000 dengan Cloud Free Tier Rp0) dan tanpa menambah durasi total proyek (MVP live lebih cepat dari target 05/01/2027).

| Diajukan oleh | Disetujui oleh |
| --- | --- |
| Rahmat Nur (Developer) · Tanggal: 27/12/2026 | Abd. Rahmad (Manajer Proyek) · Tanggal: 27/12/2026 |

---

## 2. `CTRL-05` — DAFTAR PERMINTAAN PERUBAHAN (UPDATE)

| No / CRF | Deskripsi Permintaan | Nama Pengusul | Tanggal Usulan | Tanggal Persetujuan (PM) |
| :---: | --- | --- | :---: | :---: |
| `CRF-001` | Iterasi ringan MVP (paket mikro harga tetap Rp35rb–Rp150rb, brief + batas revisi) & validasi lanjutan Asumsi A2 | Sabda Makkatutu | 08/12/2026 | 08/12/2026 |
| `CRF-002` | Penguatan produksi MVP: fleksibilitas nasional (pilot UINAM), verifikasi KTM privat tanpa NIM (UU PDP), Vercel Blob privat, Google Auth, mesin komisi, & perapian label DP bertahap | Rahmat Nur & Abd. Rahmad | 27/12/2026 | 27/12/2026 |

---

## 3. `CTRL-01` — TABEL PENELUSURAN AKTIVITAS (*ACTIVITY TRACKING TABLE*)

**Nama Proyek:** KampusKarya | **Manajer Proyek:** Abd. Rahmad | **Bidang:** Sistem Informasi | **Tanggal:** 27/12/2026

| No WBS | Deskripsi Aktivitas | Rencana Mulai | Rencana Selesai | Durasi Rencana | Aktual Mulai | Aktual Selesai | Durasi Aktual | Target / Status |
| :---: | --- | :---: | :---: | :---: | :---: | :---: | :---: | --- |
| `1.0` | Inisiasi Proyek (CP 1) | 02/12/26 | 04/12/26 | 3 hr | 02/12/26 | 04/12/26 | 3 hr | Selesai 100% |
| `2.1` | Validasi Pelanggan (CP 2 — 10 Wawancara) | 05/12/26 | 10/12/26 | 6 hr | 05/12/26 | 10/12/26 | 6 hr | Selesai 100% |
| `2.2` | Perancangan Model Bisnis, Charter & WBS (CP 3) | 11/12/26 | 15/12/26 | 5 hr | 11/12/26 | 15/12/26 | 5 hr | Selesai (`PLAN-01`) |
| `3.0` | Perencanaan Manajemen Proyek 10 KA (CP 4) | 16/12/26 | 20/12/26 | 5 hr | 16/12/26 | 20/12/26 | 5 hr | Selesai 100% (`PLAN-03..06`) |
| `4.1.1` | Desain UI/UX & Implementasi Antarmuka | 21/12/26 | 23/12/26 | 3 hr | 21/12/26 | 25/12/26 | 5 hr | Selesai (terintegrasi MVP) |
| `4.1.2` | Wawancara Lanjutan Validasi Harga Wajar UMKM (A2) | 24/12/26 | 25/12/26 | 2 hr | Terjadwal | — | — | Digabung ke sesi UAT lapangan (`10_INSTRUMEN_UAT_PENGGUNA.md`) |
| `4.2` | Implementasi Sistem Web Responsif MVP (Firebase, Vercel Blob, 47 halaman, 19 API, Komisi) | 26/12/26 | 05/01/27 | 11 hr | 25/12/26 | 27/12/26 | 3 hr | **Selesai Lebih Cepat** (Live `97eddbe`) |
| `5.1.1` | Pengujian Fungsional, Keamanan, Responsivitas & Bug Fixing | 06/01/27 | 08/01/27 | 3 hr | 26/12/26 | 27/12/26 | 2 hr | **Selesai Lebih Cepat** (34/34 unit, 3 emulator, 3 live pass, retest `97eddbe`) |
| `5.1.2` | Pelaksanaan UAT Lapangan (5 UMKM & 5 Mahasiswa) + A2 | 09/01/27 | 10/01/27 | 2 hr | — | — | — | Terjadwal (Target 28 Des 2026 – 10 Jan 2027) |
| `5.2` | Penutupan, Serah Terima & Demo Day MPSI | 11/01/27 | 15/01/27 | 5 hr | 27/12/26 *(draf)* | — | — | Draf Laporan & Pitch Deck siap; target Demo Day 15/01/2027 |

---

## 4. `CTRL-02` — ESTIMASI BIAYA PENYELESAIAN PROYEK (*ESTIMATION COST AT COMPLETION*)

**Nama Proyek:** KampusKarya | **Manajer Proyek:** Abd. Rahmad | **Bidang:** Sistem Informasi | **Tanggal:** 27/12/2026

| No WBS | Deskripsi Aktivitas | Jam Anggaran (Org×Jam) | Jam Aktual | Est. to Complete | Est. at Complete | Selisih Jam | Rp Anggaran | Rp Aktual* | Est. to Complete (Rp) | Est. at Complete (Rp) | Selisih (Rp) |
| :---: | --- | :---: | :---: | :---: | :---: | :---: | ---: | ---: | ---: | ---: | ---: |
| `1.0` | Inisiasi Proyek | 70 | 70 | 0 | 70 | 0 | 0 | 0 | 0 | 0 | 0 |
| `2.0` | Validasi Pelanggan & Model Bisnis | 160 | 160 | 0 | 160 | 0 | 150.000 | 150.000 | 0 | 150.000 | 0 |
| `3.0` | Perencanaan Manajemen Proyek (CP 4) | 90 | 90 | 0 | 90 | 0 | 50.000 | 50.000 | 0 | 50.000 | 0 |
| `4.0` | Desain, Pengembangan MVP & Validasi A2 | 174 | 150 | 24 | 174 | 0 | 225.000 | 150.000 | 75.000 | 225.000 | 0 |
| `5.0` | Pengujian, UAT, Penutupan & Demo Day | 140 | 45 | 95 | 140 | 0 | 175.000 | 0 | 175.000 | 175.000 | 0 |
| — | Cadangan Risiko (~8%) | — | — | — | — | — | 50.000 | 0 | 50.000 | 50.000 | 0 |
| **TOTAL** | | **634** | **515** | **119** | **634** | **0** | **650.000** | **350.000** | **300.000** | **650.000** | **0** |

*Rata-rata biaya tenaga kerja per jam: `Rp0` (proyek akademik tim mahasiswa; infrastruktur Vercel Hobby, Firebase Spark, Vercel Blob, dan GitHub Rp0).*  
*\*Catatan: Realisasi kas aktual tim dapat disesuaikan jika pengeluaran riil ATK/kuota lebih rendah dari pagu baseline.*

---

## 5. `CTRL-03` — LAPORAN KEMAJUAN PROYEK (PERIODE CP 3 – CP 5)

| Atribut | Isian |
| --- | --- |
| **Nama Proyek** | KampusKarya |
| **Pemilik Proyek** | Reza Maulana, S.Kom., M.T. |
| **Manajer Proyek** | Abd. Rahmad |
| **Periode** | 11 Desember 2026 s/d 27 Desember 2026 (Checkpoint 3, 4 & 5) |

**1. Status:**
Status proyek berada dalam kondisi **AHEAD OF SCHEDULE / ON TRACK (~82% selesai)**. Seluruh dokumen perencanaan CP 3–4 (`PLAN-01` s/d `PLAN-06`, `CTRL-04/05`) telah selesai, dan **pengembangan MVP web produksi (`https://kampuskarya.vercel.app/`) beserta pengujian otomatis, Firebase Emulator keamanan, pengujian live E2E, perbaikan UX (`97eddbe`), analisis kelayakan bisnis, Pitch Deck final, dan draf Laporan Akhir telah diselesaikan lebih cepat dari target 05 Januari 2027**. Sisa pekerjaan adalah pelaksanaan UAT lapangan bersama 5 UMKM & 5 Mahasiswa (sekaligus validasi ulang harga A2), pengisian opsional Evaluasi Ahli, serta Demo Day & pengesahan serah terima (`15 Januari 2027`).

**2. Perkiraan Penambahan Durasi:** `0 hari` (tetap sesuai atau lebih cepat dari target selesai `15 Januari 2027`).  
**3. Perkiraan Biaya untuk Menyelesaikan:** `Rp300.000` (sisa alokasi validasi A2/UAT lapangan Rp175.000 + cetak/Demo Day Rp75.000 + cadangan risiko Rp50.000).

---

## 6. `CTRL-06` — CATATAN PERTEMUAN (`MOM 3` — Evaluasi Pengembangan & Pengujian CP 5)

| Atribut | Isian |
| --- | --- |
| **Nama Proyek** | KampusKarya |
| **Manajer Proyek** | Abd. Rahmad |
| **Perihal** | Evaluasi rilis MVP live, hasil pengujian & perbaikan CP 5, serta persiapan UAT lapangan & Demo Day |
| **Peserta Rapat** | Abd. Rahmad, Rahmat Ubaidillah, Sabda Makkatutu, Rahmat Nur, Muh. Nur Fadillah |
| **Lokasi / Tanggal** | Kampus UIN Alauddin Makassar / Koordinasi Tim · `27/12/2026` |
| **Dibuat oleh** | Muh. Nur Fadillah (Administrator & QA) |

**A. Agenda:** (1) Review rilis live `https://kampuskarya.vercel.app/`, (2) Evaluasi hasil pengujian otomatis, emulator, & live E2E, (3) Pengesahan `CRF-002` & perbaikan `97eddbe`, (4) Persiapan UAT 5 UMKM + 5 Mahasiswa, Pitch Deck, & Laporan Akhir.  
**B. Keputusan Utama:**
1. Mengesahkan `CRF-002` untuk mendokumentasikan evolusi keamanan/privasi UU PDP, Vercel Blob, Google Auth, skala nasional, dan mesin komisi.
2. Menyepakati perbaikan label UI `97eddbe` (menghapus banner peringatan kuning "SIMULASI" dan menggantinya menjadi *"Pembayaran DP Bertahap — Verifikasi Manual Admin"*) yang telah lolos *retesting*.
3. Menjadwalkan pelaksanaan UAT lapangan (5 UMKM + 5 Mahasiswa + validasi harga A2) memakai `10_INSTRUMEN_UAT_PENGGUNA.md` sebelum Demo Day `15/01/2027`.

---

## 7. `PEDOMAN HASIL KERJA` (*WORK RESULT GUIDELINE*)

**Nama Proyek:** KampusKarya | **Manajer Proyek:** Abd. Rahmad | **Bidang:** Sistem Informasi | **Tanggal:** 27/12/2026

- **Hasil #1 — Aplikasi Web MVP Live (`https://kampuskarya.vercel.app/`)**
  - Status Scope & Jadwal: `[x] Sesuai dengan scope & jadwal` *(melampaui ekspektasi MVP dengan penguatan keamanan & komisi sesuai `CRF-002`, selesai lebih cepat dari 05/01/2027)*
  - Pengadaan Biaya: `[x] Sesuai Anggaran` *(Cloud Free Tier Rp0)*
- **Hasil #2 — Paket Pengujian, Perbaikan & Dokumentasi CP 5 (`docs/CP5/`)**
  - Status Scope & Jadwal: `[x] Sesuai dengan scope & jadwal` *(uji teknis, emulator, live E2E, perbaikan `97eddbe`, retesting, analisis kelayakan bisnis, & Pitch Deck selesai; tinggal melampirkan hasil UAT lapangan nyata)*
  - Pengadaan Biaya: `[x] Sesuai Anggaran`
- **Hasil #3 — Pitch Deck Final & Laporan Akhir Proyek**
  - Status Scope & Jadwal: `[x] Sesuai dengan scope & jadwal` *(Pitch Deck 11 slide di Google Slides & Laporan Akhir selesai disusun, siap untuk Demo Day 15/01/2027)*
  - Pengadaan Biaya: `[x] Sesuai Anggaran`

---

## 8. Draf Paket Penutupan Proyek (`CLOS-01` s/d `CLOS-04`) — Siap Pengesahan Demo Day

### 8.1 `CLOS-01` — LAPORAN PELAKSANAAN PROYEK *(Draf)*
No. `001/LPP-MPSI/FST-UINAM/I/2027`

Yang bertanda tangan di bawah ini:
- **Nama:** Abd. Rahmad (`NIM 60900125005`)
- **Jabatan:** Manajer Proyek (*Project Manager*)
- **Alamat:** Kampus II UIN Alauddin Makassar, Samata, Gowa

Selaku Pelaksana Proyek **KampusKarya** dengan spesifikasi yang tercantum dalam *"Dokumen Definisi Proyek"* (`INIT-01 v1.1`) dan *"Dokumen Perencanaan Manajemen Proyek"* (`PLAN-06 v1.0`, berikut perubahan `CRF-001` & `CRF-002`). Dengan ini kami melaporkan bahwa pelaksanaan proyek **KampusKarya** berdasarkan Surat Penugasan Nomor `001/ST-MPSI/FST-UINAM/XII/2026` tanggal 03 Desember 2026 telah dilaksanakan dengan baik sesuai ketentuan yang berlaku.

*Makassar, .... Januari 2027 — Pelaksana Proyek: **Abd. Rahmad** (Manajer Proyek)*

---

### 8.2 `CLOS-02` — LAPORAN PENYELESAIAN PROYEK *(Draf)*
No. `001/LPenP-MPSI/FST-UINAM/I/2027`

Yang bertanda tangan di bawah ini:
- **Nama:** Reza Maulana, S.Kom., M.T.
- **Jabatan:** Pemilik Proyek (*Project Owner*)
- **Alamat:** Fakultas Sains & Teknologi, UIN Alauddin Makassar

Selaku Pengawas Pelaksana Proyek **KampusKarya**, berdasarkan Laporan Pelaksanaan Proyek nomor `001/LPP-MPSI/FST-UINAM/I/2027` dari Manajer Proyek, bersama ini melaporkan bahwa penyelesaian proyek **KampusKarya** berdasarkan Surat Penugasan Nomor `001/ST-MPSI/FST-UINAM/XII/2026` telah diselesaikan dengan baik.

*Makassar, .... Januari 2027 — Pengawas Pelaksana Proyek: **Reza Maulana, S.Kom., M.T.** (Pemilik Proyek)*

---

### 8.3 `CLOS-03` — BERITA ACARA PENYELESAIAN PROYEK *(Draf)*
No. `001/BAPP-MPSI/FST-UINAM/I/2027`

Yang bertanda tangan di bawah ini:
1. **Reza Maulana, S.Kom., M.T.** — Pemilik Proyek (*Pengawas Proyek*)
2. **Abd. Rahmad** — Manajer Proyek (*Pelaksana Proyek*)

Menerangkan bahwa Proyek **KampusKarya** berdasarkan Surat Tugas Nomor `001/ST-MPSI/FST-UINAM/XII/2026` tanggal 03 Desember 2026 telah selesai dikerjakan.

*Makassar, .... Januari 2027 — Pelaksana Proyek: **Abd. Rahmad** | Pengawas Proyek: **Reza Maulana, S.Kom., M.T.***

---

### 8.4 `CLOS-04` — BERITA ACARA SERAH TERIMA PROYEK *(Draf)*
No. `001/BAST-MPSI/FST-UINAM/I/2027`

Pada hari ini ........ tanggal .... bulan Januari tahun 2027, kami yang bertanda tangan di bawah ini:
1. **Reza Maulana, S.Kom., M.T.** — Pemilik Proyek (*Project Owner*)
2. **Abd. Rahmad** — Manajer Proyek (*Project Manager*)

Menerangkan bahwa pelaksanaan Proyek **KampusKarya** berdasarkan Surat Penugasan Nomor `001/ST-MPSI/FST-UINAM/XII/2026` telah selesai dan diserahterimakan berdasarkan Berita Acara Penyelesaian Proyek Nomor `001/BAPP-MPSI/FST-UINAM/I/2027` dan Laporan Penyelesaian Proyek Nomor `001/LPenP-MPSI/FST-UINAM/I/2027`, mencakup seluruh kode sumber, aplikasi web live (`https://kampuskarya.vercel.app/`), Pitch Deck, dan seluruh dokumentasi CP 1–5.

*Makassar, .... Januari 2027 — Pelaksana: **Abd. Rahmad** (Manajer Proyek) | Pengawas Pelaksana: **Reza Maulana, S.Kom., M.T.** (Pemilik Proyek)*
