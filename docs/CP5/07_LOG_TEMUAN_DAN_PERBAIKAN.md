# 07 — Log Temuan, Analisis Masalah, dan Perbaikan — Checkpoint 5

Dokumen ini mencatat secara objektif seluruh temuan nyata dari audit sistem, pengujian otomatis/emulator, dan pengujian langsung pada **https://kampuskarya.vercel.app/**, beserta perbaikan yang telah diterapkan dan item tindak lanjut pasca-MVP.

---

## 1. Daftar Temuan & Status Perbaikan

| ID | Sumber Temuan | Prioritas | Deskripsi Masalah / Temuan | Tindakan Perbaikan yang Dilakukan | Referensi Commit / Bukti | Status |
| :---: | --- | :---: | --- | --- | --- | :---: |
| `FIND-01` | Live Audit `/katalog` (27 Des 2026) | **High (UX/Demo)** | Katalog live pada `https://kampuskarya.vercel.app/katalog` menampilkan `0 layanan ditemukan` setelah pembersihan data demo sehingga pengunjung/penguji tidak melihat contoh layanan. | Dibuat 2 akun uji terverifikasi (`qa.mahasiswa.cp5@kampuskarya.test` & `qa.umkm.cp5@kampuskarya.test`), dipublikasikan portofolio & layanan riil (`Desain Banner & Menu Promosi UMKM`, `Rp 45.000`), serta diselesaikan 1 siklus pesanan berulasan `5.0`. *(Rekomendasi pra-Demo Day: tambahkan 3–5 layanan pilot mahasiswa nyata.)* | Layanan `YpGJhcjOcyXg3LsG1GQM`, Pesanan `KK-202612-B3Q8V` | **RESOLVED (Pilot Active)** |
| `FIND-02` | Live Audit & Umpan Balik Pemilik Proyek (27 Des 2026) | **Medium (UX)** | Tampilan live masih menampilkan banner peringatan kuning `"SIMULASI PEMBAYARAN DP (KHUSUS PENGUJIAN MVP)"`, badge `SIMULASI`, teks `"DP Simulasi"`, serta tombol `"Pakai Contoh Bukti Simulasi"` di halaman detail pesanan UMKM tanpa guard `IS_DEMO`. | 1. Merapikan 24 file UI (`Notices.tsx`, `constants.ts`, `order-status.ts`, `PublicFooter.tsx`, `OrderDetailShared.tsx`, halaman publik & 3 dashboard) menjadi label profesional **"Pembayaran DP Bertahap (Verifikasi Manual Admin)"** dan **"DP Awal"** (tetap jujur bahwa verifikasi manual tanpa payment gateway otomatis, selaras dengan `PLAN-06`).<br>2. Mengunci tombol `"Pakai Contoh Bukti (DEMO)"` dengan guard `IS_DEMO` agar tidak pernah muncul di produksi live.<br>3. Deploy ke Vercel Production. | Commit `97eddbe` (`24 files changed`), Vercel `dpl_GjEHw1LKquhqJLMeF8ZmmgGS6Z4Q` | **FIXED & VERIFIED** |
| `FIND-03` | Live Audit Akun Uji (27 Des 2026) | **Low (UX)** | Penamaan akun uji awal memakai teks dalam kurung `(Uji CP5)` sehingga terlihat kurang natural di antarmuka publik. | Menghapus seluruh teks dalam kurung pada Firebase Auth & Firestore (`Rafi Pratama`, `Hendra Wijaya`, `Warung Kantin Samata`) serta menjaga judul portofolio, layanan, dan brief bersih natural. | Pembaruan Firebase Auth & Firestore `kampuskarya-mvp-853` | **FIXED & VERIFIED** |
| `FIND-04` | Audit Dokumentasi (`AUD-01`) | **Low (Docs)** | Dokumentasi lama (`README.md`, `docs/MVP_FEATURES.md`, `docs/DATABASE_SCHEMA.md`) belum sinkron dengan kode aktual (tertulis 40 halaman/15 koleksi/16 tes, padahal aktual 47 rute halaman/20 koleksi/34 tes + Vercel Blob + Komisi). | Memperbarui `README.md`, `docs/MVP_FEATURES.md`, `docs/DATABASE_SCHEMA.md`, dan menyusun dokumen induk `docs/CP5/00_DOKUMENTASI_PENGEMBANGAN.md`. | Pembaruan berkas dokumentasi (27 Des 2026) | **FIXED & VERIFIED** |
| `FIND-05` | Lingkungan Uji Lokal | **Low (Env)** | Default `java` di `PATH` sistem adalah OpenJDK 17, sedangkan `firebase-tools@15.19.0` mewajibkan JDK 21+ untuk menjalankan Firebase Emulator. | Menggunakan JDK `25.0.2` yang sudah terpasang di mesin (`C:\Program Files\Java\jdk-25.0.2`) via `JAVA_HOME` sehingga ketiga suite Emulator berjalan lancar 100%. | Log `emu_upload.log`, `emu_rules.log`, `emu_commission.log` | **RESOLVED** |
| `FIND-06` | Audit Dependensi & Infrastruktur (`AUD-02`, `AUD-03`) | **Low / Info (Pasca-MVP)** | (a) `npm audit` melaporkan 8 kerentanan *moderate* transitif pada `uuid` melalui `firebase-admin@13.10.0` (upgrade ke v14 berisiko *breaking change* ESM di Vercel); (b) Rate limiter masih *in-memory* per instance serverless; (c) Pembayaran DP masih verifikasi manual Admin (tanpa payment gateway otomatis). | Dicatat pada *roadmap* pasca-MVP: pantau patch `firebase-admin`, migrasi rate limiter ke Upstash Redis, dan integrasi Midtrans/Xendit saat transisi komersial. | `docs/CP5/01_AUDIT_KONDISI_SISTEM.md`, `09_ANALISIS_BIAYA_DAN_KELAYAKAN.md` | **DEFERRED (POST-MVP)** |

---

## 2. Slot Temuan Tambahan dari UAT Calon Pengguna & Evaluasi Ahli

> *Tabel di bawah disiapkan untuk menampung temuan dan perbaikan lanjutan setelah tim melaksanakan UAT bersama 5 UMKM & 5 Mahasiswa ([10_INSTRUMEN_UAT_PENGGUNA.md](./10_INSTRUMEN_UAT_PENGGUNA.md)) serta Evaluasi Ahli ([05_FORM_EVALUASI_AHLI.md](./05_FORM_EVALUASI_AHLI.md)).*

| ID | Sumber (UAT / Ahli) | Prioritas | Deskripsi Umpan Balik | Rencana / Realisasi Perbaikan | Status |
| :---: | --- | :---: | --- | --- | :---: |
| `UAT-FB-01` | *[Menunggu pelaksanaan UAT]* | — | *[Diisi setelah uji pengguna nyata]* | — | `PENDING` |
