# 08 — Hasil Pengujian Ulang (*Retesting*) — Checkpoint 5

| Atribut | Keterangan |
| --- | --- |
| **Versi Retesting** | `main` commit `97eddbe403b62c62b0721b3a2e90292af2036f48` |
| **Deployment Vercel Production** | `dpl_GjEHw1LKquhqJLMeF8ZmmgGS6Z4Q` (`STATE: READY`) — `https://kampuskarya.vercel.app/` |
| **Tanggal Retesting** | 27 Desember 2026 |
| **Fokus Retesting** | Verifikasi perbaikan `FIND-01`, `FIND-02`, `FIND-03`, `FIND-04` serta *regression check* alur penuh produksi (Deliverable → Revisi Terbatas → Selesai → Ulasan → Rating Publik → Keamanan Private File) |

---

## 1. Hasil Retesting Perbaikan (*Before vs After*)

| ID Temuan | Kondisi Sebelum Perbaikan (`9ac6c2e`) | Kondisi Setelah Perbaikan (`97eddbe`) | Bukti Verifikasi | Status Retest |
| :---: | --- | --- | --- | :---: |
| `FIND-01` | `/katalog` dan beranda live kosong (`0 layanan ditemukan`). | `/katalog` & beranda menampilkan layanan aktif `"Desain Banner & Menu Promosi UMKM"` dengan rating nyata **`5.0 (1)`**. | [04_live_beranda_setelah_perbaikan.png](./evidence/04_live_beranda_setelah_perbaikan.png) | **PASS** |
| `FIND-02` | Banner kuning `"SIMULASI PEMBAYARAN DP (KHUSUS PENGUJIAN MVP)"`, badge `SIMULASI`, label `DP Simulasi`, dan tombol `"Pakai Contoh Bukti Simulasi"` muncul di halaman live. | Banner berubah rapi menjadi info netral `"Pembayaran DP Bertahap (Verifikasi Manual Admin)"`, label menjadi `"DP Awal"` & `"Riwayat Pembayaran DP"`, badge `SIMULASI` dihapus, footer bersih, dan tombol contoh bukti terkunci khusus `IS_DEMO`. | Verifikasi langsung di `/`, `/layanan/YpGJhcjOcyXg3LsG1GQM`, `/dashboard/mahasiswa/pesanan/...`, dan `/dashboard/umkm/pesanan/...` (0 kemunculan kata `simulasi` pada UI utama). | **PASS** |
| `FIND-03` | Nama akun uji memakai teks dalam kurung `(Uji CP5)`. | Seluruh nama tampil natural (`Rafi Pratama`, `Hendra Wijaya`, `Warung Kantin Samata`) pada kartu layanan, detail pesanan, riwayat, dan ulasan. | Live Pass 3 pada `https://kampuskarya.vercel.app/` | **PASS** |
| `FIND-04` | `README.md`, `MVP_FEATURES.md`, `DATABASE_SCHEMA.md` mencantumkan jumlah halaman/koleksi/tes versi lama. | Seluruh dokumen diselaraskan (47 rute halaman, 20 koleksi Firestore, 34 unit test, 19 API, Vercel Blob, Komisi) & dilengkapi `00_DOKUMENTASI_PENGEMBANGAN.md`. | Inspeksi file `README.md`, `docs/MVP_FEATURES.md`, `docs/DATABASE_SCHEMA.md`, `docs/CP5/00_DOKUMENTASI_PENGEMBANGAN.md` | **PASS** |

---

## 2. Pengujian Regresi Pasca-Perbaikan (`97eddbe`)

| Jenis Uji Regresi | Hasil | Keterangan |
| --- | :---: | --- |
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | Exit code `0`, 0 galat TypeScript |
| `npm test` (`tests/*.test.ts`) | **PASS** | `34/34` lulus, `0` gagal (`1,58 detik`) |
| `npm run build` (`next build`) | **PASS** | Exit code `0`, 66 rute terbangun bersih (49 statis) |
| Live E2E Pass 3 di `https://kampuskarya.vercel.app/` | **PASS** | Unggah deliverable v1 (`HTTP 200`/`201`) → revisi 1/1 (`HTTP 201`) → deliverable v2 (`HTTP 201`) → blokir `"Batas Revisi Paket Habis"` → konfirmasi selesai (`HTTP 200`) → ulasan 5 bintang (`HTTP 201`) & blokir duplikat → proteksi `GET /api/files/...` tanpa login (`HTTP 401`) |

---

## 3. Kesimpulan Retesting

Seluruh perbaikan pada commit `97eddbe` telah terverifikasi **PASS** tanpa menimbulkan regresi pada fungsionalitas inti, validasi, maupun lapisan keamanan. Aplikasi **`https://kampuskarya.vercel.app/`** dinyatakan **siap untuk tahap UAT bersama 5 UMKM & 5 Mahasiswa serta demonstrasi Demo Day MPSI**.
