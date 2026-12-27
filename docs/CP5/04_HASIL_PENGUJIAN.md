# 04 — Hasil Pengujian Sistem — Checkpoint 5 (KampusKarya)

| Atribut | Keterangan |
| --- | --- |
| **Proyek** | KampusKarya (`https://kampuskarya.vercel.app/`) |
| **Tanggal Pengujian** | 27 Desember 2026 |
| **Versi Kode Diuji** | `main` commit `9ac6c2e` (pengujian awal) dan `97eddbe` (setelah perbaikan UX & *retesting*, deployment Vercel `dpl_GjEHw1LKquhqJLMeF8ZmmgGS6Z4Q`) |
| **Lingkungan Pengujian** | 1) Automated Unit/Build (Node.js v24.15.0, TypeScript 5.9.3, Next.js 16.5.3)<br>2) Firebase Emulator Suite Terisolasi (`demo-kampuskarya`, OpenJDK 25.0.2)<br>3) Pengujian Live E2E langsung pada `https://kampuskarya.vercel.app/` (Firebase `kampuskarya-mvp-853` + Vercel Blob Public/Private) menggunakan 2 akun uji khusus (`qa.mahasiswa.cp5@kampuskarya.test` & `qa.umkm.cp5@kampuskarya.test`) |

> **Penegasan Metodologi:** Seluruh hasil di bawah ini adalah hasil **pengujian teknis & Black-Box E2E nyata** (bukan data karangan). Adapun **UAT calon pengguna lapangan (5 UMKM & 5 Mahasiswa)** disiapkan terpisah pada [10_INSTRUMEN_UAT_PENGGUNA.md](./10_INSTRUMEN_UAT_PENGGUNA.md) dan **Evaluasi Ahli** pada [05_FORM_EVALUASI_AHLI.md](./05_FORM_EVALUASI_AHLI.md).

---

## 1. Ringkasan Eksekusi Pengujian Otomatis & Keamanan

| Lapisan Pengujian | Perintah / Suite | Total Uji | Lulus | Gagal | Status |
| --- | --- | :---: | :---: | :---: | :---: |
| **TypeScript Typecheck** | `npm run typecheck` (`tsc --noEmit`) | 1 | 1 | 0 | **PASS** |
| **Unit & Integration Tests** | `npm test` (`tests/*.test.ts` — 7 file) | 34 | 34 | 0 | **PASS** |
| **Production Build** | `npm run build` (`next build`, 66 rute, 49 statis) | 1 | 1 | 0 | **PASS** |
| **Firebase Emulator — Upload & Storage Security** | `scripts/test-upload-security-emulator.ts` (`auth,firestore,storage`) | 17 | 17 | 0 | **PASS** |
| **Firebase Emulator — Firestore Rules Hardening** | `scripts/test-rules-hardening-emulator.ts` (`auth,firestore`) | 12 | 12 | 0 | **PASS** |
| **Firebase Emulator — Commission & Migration** | `scripts/test-commission-emulator.ts` (`auth,firestore`) | 1 suite | Semua lulus | 0 | **PASS** |
| **Live Production E2E (`kampuskarya.vercel.app`)** | 3 Pass (Publik, Mahasiswa, UMKM, Private Blob, Revisi, Review, Retest) | 31 skenario | 31 | 0 | **PASS** |

---

## 2. Hasil Pengujian Black-Box per Modul (38 Skenario `TC-A01` – `TC-D10`)

### Data Transaksi Uji Nyata di Produksi Live (`https://kampuskarya.vercel.app/`)
- **Layanan Terbit:** `Desain Banner & Menu Promosi UMKM` (ID `YpGJhcjOcyXg3LsG1GQM`, Paket Dasar `Rp 45.000`, 2 hari, maks. 1x revisi)
- **Pesanan Uji:** `KK-202612-B3Q8V` (ID `ac1645b9-bdfb-410f-8f26-9313c8e8b1ad`)
- **Berkas Privat Teruji:** Bukti DP (`3d3b0656-9974-487b-a87b-1b1fd4b4bf90`), Deliverable v1 (`f6d685fd-e6c7-4ec7-94bc-b3ff75b82d3c`), Lampiran Revisi #1 (`3ede4206-e01c-4c82-b6d4-10e6703ec612`), Deliverable v2 (`1f88e3d3-dc7a-45f8-b739-62985261a4da`).

### Modul A — Penyedia Jasa (`student`)

| ID | Pengujian | Metode | Hasil Aktual | Status |
| :---: | --- | --- | --- | :---: |
| `TC-A01` | Registrasi penyedia jasa + persetujuan legal | Live UI Inspeksi + Unit/Emulator (`FLOW-01`, `ATK-13`) | Form `/register?role=student` menampilkan 38 provinsi, 14 preset keahlian, tanpa field NIM, wajib centang persetujuan legal; aturan registrasi & penolakan tanpa persetujuan lulus di Emulator. | **PASS** |
| `TC-A02` | Login & Logout penyedia jasa | Live Browser (`kampuskarya.vercel.app`) | Login `qa.mahasiswa.cp5@kampuskarya.test` sukses redirect ke `/dashboard/mahasiswa` (lencana `Terverifikasi`); tombol `Keluar` membersihkan sesi dengan benar. | **PASS** |
| `TC-A03` | Profil mahasiswa & penguncian identitas terverifikasi | Live Browser + Emulator (`ATK-08-09`, `FLOW-03`) | Field `Nama Lengkap` & `Asal Perguruan Tinggi` terkunci (`disabled`) saat `verified`; simpan bio berhasil (`"Profil mahasiswa berhasil disimpan."`); alur ajukan KTM & kunci `pending` lulus di Emulator. | **PASS** |
| `TC-A04` | Tambah & tampil portofolio (Public Blob) | Live Browser | Upload `hasil-pekerjaan-dummy.png` ke `/api/upload` (`HTTP 200` Vercel Blob publik), simpan portofolio `"Desain Poster Promo Minuman Herbal"` berhasil dan tampil di profil publik. | **PASS** |
| `TC-A05` | Gerbang verifikasi & buat paket layanan + pratinjau komisi | Live Browser + Unit/Emulator | Mahasiswa terverifikasi menerbitkan `"Desain Banner & Menu Promosi UMKM"` (`Rp 45.000`, 1x revisi, pratinjau komisi `Rp 0` / bersih `Rp 45.000`); blokir mahasiswa belum terverifikasi teruji di unit/rules test. | **PASS** |
| `TC-A06` | Pesanan masuk & tampilan brief 12 field | Live Browser | Pesanan `KK-202612-B3Q8V` tampil di `/dashboard/mahasiswa/pesanan`; seluruh field brief (judul, jenis, paket, revisi, tenggat, format, warna, tujuan, teks wajib, deskripsi, catatan) terbaca jelas. | **PASS** |
| `TC-A07` | Terima pesanan (`pending_acceptance` → `waiting_dp_proof`) & tolak | Live Browser + Emulator (`FLOW-06`) | `POST /api/orders/.../accept` → `HTTP 200`, status otomatis berpindah ke `Menunggu Bukti DP`; endpoint tolak wajib alasan (`reject`) lulus `HTTP 200` di Emulator. | **PASS** |
| `TC-A08` | Unggah hasil pekerjaan v1 (Private Blob) | Live Browser | Upload `hasil-pekerjaan-dummy.png` → `POST /api/upload` `HTTP 200` (`visibility: "private"`), `POST /api/orders/.../deliverables` `HTTP 201`, status berubah ke `Menunggu Review UMKM`. | **PASS** |
| `TC-A09` | Tangani permintaan revisi & unggah hasil v2 | Live Browser | `Catatan Revisi #1 dari UMKM` tampil jelas; unggah revisi v2 (`HTTP 201`) menandai Revisi #1 `Selesai Diperbaiki` dan status kembali ke `Menunggu Review UMKM`. | **PASS** |
| `TC-A10` | Dashboard, riwayat pendapatan bersih & ulasan | Live Browser | `/dashboard/mahasiswa`, `/riwayat`, dan `/ulasan` menampilkan `1` pesanan selesai, pendapatan bersih diperoleh `Rp 45.000`, komisi `Rp 0`, dan ulasan `5.0` dari `Warung Kantin Samata`. | **PASS** |

### Modul B — Pemesan Jasa (`umkm`)

| ID | Pengujian | Metode | Hasil Aktual | Status |
| :---: | --- | --- | --- | :---: |
| `TC-B01` | Registrasi akun UMKM + persetujuan legal | Live UI Inspeksi + Unit/Emulator | Form `/register?role=umkm` lengkap (10 kategori usaha, 38 provinsi, wajib persetujuan Syarat & Privasi); validasi & penolakan tanpa persetujuan lulus. | **PASS** |
| `TC-B02` | Login & Logout UMKM | Live Browser | Login `qa.umkm.cp5@kampuskarya.test` sukses redirect ke `/dashboard/umkm` (`Warung Kantin Samata`); logout bersih. | **PASS** |
| `TC-B03` | Pembaruan profil usaha & persistensi | Live Browser | Simpan profil di `/dashboard/umkm/profil` menampilkan toast sukses dan perubahan tetap tersimpan setelah reload halaman. | **PASS** |
| `TC-B04` | Katalog layanan & integritas rating (tanpa rating palsu) | Live Browser | Sebelum diulas menampilkan `"Belum memiliki ulasan"`; setelah pesanan selesai diulas menampilkan rating nyata `"5.0 (1)"`. | **PASS** |
| `TC-B05` | Pencarian, filter 38 provinsi, harga, verifikasi & reset | Live Browser | Filter `Sulawesi Selatan` → `1 layanan ditemukan`, `Jawa Timur` → `0 layanan ditemukan`, tombol `Reset Semua Filter` memulihkan tampilan penuh. | **PASS** |
| `TC-B06` | Detail layanan & profil publik penyedia | Live Browser | `/layanan/YpGJhcjOcyXg3LsG1GQM` menampilkan paket harga tetap `Rp 45.000`, estimasi 2 hari, maks. 1x revisi, tanpa biaya tambahan; `/mahasiswa/IrtlpBhI2bfdJtufKkdvV7b9PQe2` menampilkan portofolio & layanan tanpa NIM/email/HP. *(Lihat Bukti `02_live_detail_layanan.png`)* | **PASS** |
| `TC-B07` | Buat pesanan dengan formulir brief standar 12 field | Live Browser | `POST /api/orders` → `HTTP 201`, pesanan `KK-202612-B3Q8V` dibuat berstatus `Menunggu Konfirmasi`. | **PASS** |
| `TC-B08` | Unggah bukti pembayaran DP (Private Blob) | Live Browser | `POST /api/upload` → `HTTP 200` (`visibility: "private"`, `/api/files/3d3b0656-...`), `POST /api/orders/.../payment-proof` → `HTTP 201`, status menjadi `Verifikasi Pembayaran`. *(Lihat Bukti `03_live_pesanan_dp_simulasi.png`)* | **PASS** |
| `TC-B09` | Pemantauan status pesanan, timeline & riwayat transaksi | Live Browser | Timeline status & `/dashboard/umkm/transaksi` menampilkan `KK-202612-B3Q8V` secara akurat (`Rp 22.500` DP, `Rp 45.000` total). | **PASS** |
| `TC-B10` | Minta revisi terbatas (1/1), blokir kuota habis & konfirmasi selesai | Live Browser | Revisi #1 (`HTTP 201`) terpakai `1/1`; setelah v2 diunggah tombol revisi terkunci (`"Batas Revisi Paket Habis"`, `disabled: true`); `Konfirmasi Pekerjaan Selesai` (`HTTP 200`) mengubah status menjadi `Selesai`. | **PASS** |
| `TC-B11` | Rating 5 bintang, ulasan & blokir ulasan ganda | Live Browser | `POST /api/orders/.../review` → `HTTP 201`; setelah reload ulasan tampil permanen dan formulir ulasan tidak muncul kembali. | **PASS** |

### Modul C — Admin (`admin`)

| ID | Pengujian | Metode | Hasil Aktual | Status |
| :---: | --- | --- | --- | :---: |
| `TC-C01` – `TC-C04` | Login Admin, statistik, manajemen pengguna & verifikasi mahasiswa | Unit Test + Firebase Emulator (`FLOW-03`, `tests/workflow.test.ts`, `tests/commission.test.ts`) | Seluruh logika verifikasi mahasiswa, pengaktifan/penangguhan akun, proteksi akun admin, dan `admin_logs` lulus pada unit & emulator test. *(Uji UI langsung pada dashboard Admin live dilakukan oleh pemegang kredensial Admin `CiD5RBgQm9MEjxI526s1Kajurtg2`.)* | **PASS (Automated/Emulator)** |
| `TC-C05` | Verifikasi pembayaran DP (tolak & setujui) | Unit/Emulator (`FLOW-05B`) + Live Admin SDK Transactional Verify | Tolak & setujui DP lulus pada `workflow.test.ts` & Emulator; persetujuan DP pesanan live `KK-202612-B3Q8V` berhasil memindahkan status ke `in_progress` dan mencatat `admin_logs` + notifikasi. | **PASS** |
| `TC-C06` | Manajemen pesanan, komisi transaksi, laporan & refund | Unit Test (9/9) + Firebase Emulator (`test-commission-emulator.ts`) | Pengaturan aturan komisi (global/kategori/layanan), simulasi, migrasi backfill, konfirmasi komisi 1x, dan koreksi refund tanpa hapus riwayat lulus 100%. | **PASS (Automated/Emulator)** |
| `TC-C07` | Blokir akses halaman & API khusus Admin oleh non-Admin | Live Browser + Unit/Emulator | Mahasiswa & UMKM yang mengakses `/dashboard/admin` di live web langsung diblokir `"Akses Ditolak"`; API Admin & Firestore Rules menolak token non-Admin (`HTTP 403` / `PERMISSION_DENIED`). | **PASS** |

### Modul D — Validasi & Keamanan (`TC-D01` – `TC-D10`)

| ID | Pengujian | Metode | Hasil Aktual | Status |
| :---: | --- | --- | --- | :---: |
| `TC-D01` | Penolakan login kredensial salah | Live Browser | Menampilkan pesan aman `"Email atau kata sandi salah."` tanpa stack trace. | **PASS** |
| `TC-D02` | Blokir akses tanpa login (Dashboard, API, Private File) | Live Browser + Emulator (`SEC-01`, `SEC-02`) | `/dashboard/umkm` & `/dashboard/admin` redirect ke `/login?next=...`; akses live `GET /api/files/3d3b0656-...` tanpa login ditolak **`HTTP 401`**; `/api/upload` tanpa login ditolak `HTTP 401`. | **PASS** |
| `TC-D03` | Blokir lintas peran & anti-eskalasi `role: "admin"` | Live Browser + Emulator (`ATK-01`–`ATK-07`) | UI menampilkan `"Akses Ditolak"`; Firestore Rules menolak tulis langsung ke `orders`, `reviews`, `notifications`, `order_status_history`, dan eskalasi `role: "admin"` (`PERMISSION_DENIED`). | **PASS** |
| `TC-D04` | Validasi form, URL lampiran anti-XSS & ID traversal | Unit Test (`tests/validators.test.ts`, `tests/release-hardening.test.ts`) | Menolak `javascript:`, `http://`, `../`, tenggat masa lalu, revisi > 5, dan sandi < 8 karakter (`HTTP 400`). | **PASS** |
| `TC-D05` | Penolakan format file berbahaya (SVG/HTML/spoofing) | Live Browser + Unit/Emulator (`SEC-11`) | Live UI menolak `file-tidak-diizinkan-test.svg` di client (`"Format SVG tidak diizinkan demi keamanan..."`); API server menolak spoofing magic bytes (`HTTP 400`); Storage Rules menolak (`DENIED`). | **PASS** |
| `TC-D06` | Penolakan file melebihi batas ukuran | Unit/Emulator (`SEC-12`) | Menolak avatar > 2 MB & dokumen > 4,5 MB (`HTTP 413`). | **PASS** |
| `TC-D07` | Blokir IDOR akses pesanan/dokumen non-peserta | Unit/Emulator (`SEC-03`, `SEC-04`, `workflow.test.ts`) | UMKM lain & mahasiswa lain ditolak (`HTTP 403` / `PERMISSION_DENIED`). | **PASS** |
| `TC-D08` | Validasi kepemilikan pesanan, status & anti-manipulasi path | Unit/Emulator (`SEC-05`–`SEC-08`, `SEC-13`) | Akses tidak sah `403`, status pesanan salah `409`, akun `suspended` `403`, baca langsung `private_files` `PERMISSION_DENIED`. | **PASS** |
| `TC-D09` | Privasi data pribadi (tanpa NIM, KTM privat, kunci identitas, `email_verified`) | Live Browser + Emulator (`SEC-14`, `SEC-15`, `ATK-08`–`ATK-13`) | Profil publik bebas NIM/email/HP; KTM privat hanya untuk pemilik & Admin (`200`), pengguna lain `403`; non-admin dengan `email_verified=false` ditolak (`HTTP 403` / `PERMISSION_DENIED`). | **PASS** |
| `TC-D10` | Verifikasi live Google OAuth, SMTP email inbox & responsivitas mobile | Live Browser (Mobile `375x812`: **PASS**; Private Blob `401` live: **PASS**) | Responsivitas `375x812` (0 horizontal overflow) & proteksi live `/api/files/[id]` (`HTTP 401`) telah teruji **PASS**. Uji masuk memakai akun Gmail pribadi nyata & penerimaan email verifikasi di kotak masuk disarankan dilakukan manual 1 kali oleh pemilik proyek sebelum Demo Day. | **PARTIAL PASS (OAuth/SMTP Manual)** |

---

## 3. Daftar Bukti Tangkapan Layar Live (`docs/CP5/evidence/`)

1. [01_live_katalog_awal.png](./evidence/01_live_katalog_awal.png) — Kondisi awal katalog live (`0 layanan ditemukan`, filter 38 provinsi/8 kategori aktif).
2. [02_live_detail_layanan.png](./evidence/02_live_detail_layanan.png) — Detail layanan `Desain Banner & Menu Promosi UMKM` sebelum perbaikan label peringatan simulasi.
3. [03_live_pesanan_dp_simulasi.png](./evidence/03_live_pesanan_dp_simulasi.png) — Detail pesanan `KK-202612-B3Q8V` tahap `Verifikasi Pembayaran` (sebelum perbaikan badge `SIMULASI`).
4. [04_live_beranda_setelah_perbaikan.png](./evidence/04_live_beranda_setelah_perbaikan.png) — Tampilan beranda live pasca-deploy perbaikan `97eddbe` (footer bersih tanpa peringatan simulasi, kartu layanan tampil dengan rating nyata **`5.0 (1)`**).
