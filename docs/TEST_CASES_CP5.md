# Dokumentasi Test Case & Quality Assurance (CP5) — KampusKarya MVP

> **Pemisahan Pengujian Teknis Developer vs User Acceptance Testing (UAT)**
> - **Bagian A** adalah hasil **Pengujian Teknis Developer** (automated tests via `npm test`, `npm run typecheck`, `npm run build`, pengujian keamanan upload/download pada **Firebase Emulator Suite** terisolasi, audit keamanan backend Firebase live, serta verifikasi live E2E di browser pada `https://kampuskarya.vercel.app`).
> - **Bagian B** adalah **Template UAT untuk Calon Pengguna (UMKM & Mahasiswa)** yang sengaja dibiarkan kosong (*Belum Dilaksanakan*) karena pengujian lapangan bersama UMKM dan mahasiswa sungguhan belum dijalankan dan **tidak boleh dikarang**.

---

## Bagian A.1 — Hasil Pengujian Fungsional & Integrasi

**Lingkungan Uji:**
- **Lokal & CI Build:** Windows, Node.js v24.15.0, Next.js 16.5.3, React 19.3.1, TypeScript 5.9.3, Zod v4 (`npm run typecheck`, `npm test`, `npm run build`).
- **Produksi Live:** `https://kampuskarya.vercel.app` (Vercel Production dengan `NEXT_PUBLIC_APP_MODE=firebase`), Firebase Auth & Cloud Firestore (`kampuskarya-mvp-853`), Firestore Security Rules aktif.

| Test ID | Fitur | Skenario | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status |
| --- | --- | --- | --- | --- | --- | :---: |
| TC-01 | Registrasi Nasional & Validasi Peran | Penolakan peran `admin`, validasi field nasional Mahasiswa & UMKM, dan tanpa field NIM | Uji `registerSchema` (`tests/validators.test.ts`), audit form `/register` di produksi, dan uji batch registrasi live Firebase Auth + Firestore. | Registrasi peran `admin` & sandi < 8 karakter ditolak; Mahasiswa & UMKM nasional berhasil tanpa NIM. | Lulus pada `npm test`, live backend audit, dan inspeksi form `/register` produksi (38 provinsi, 2 tab peran). | **PASS** |
| TC-02 | Login Firebase & Mode Produksi | Verifikasi produksi memakai Firebase (bukan Mode DEMO) & login 3 peran | Buka `/` dan `/login` di `https://kampuskarya.vercel.app`, login sebagai Mahasiswa, UMKM, dan Admin. | Tidak ada banner MODE DEMO; autentikasi via Firebase Auth berhasil; redirect sesuai peran; logout bersih. | Tidak ada banner DEMO; seluruh login via Firebase Auth (`HTTP 200`) berhasil & redirect sesuai peran. | **PASS** |
| TC-03 | Role-Based Access Control (RBAC) | Pembatasan akses antar peran & pencegahan eskalasi peran di Firestore Rules | Uji akses silang role di UI (`RoleGuard`) serta uji tulis langsung ke Firestore (`role: "admin"`, `verificationStatus: "verified"`) melalui klien non-admin. | Akses UI antar peran ditolak; Firestore Rules menolak eskalasi `role` dan manipulasi `verificationStatus`. | UI menampilkan "Akses Ditolak"; Firestore Rules mengembalikan `PERMISSION_DENIED`. | **PASS** |
| TC-04 | Isolasi Data Pesanan & Bukti DP | Non-peserta mencoba membaca detail pesanan, brief, atau bukti DP milik pengguna lain | Uji `getOrderDetail` (`tests/workflow.test.ts`) dan akses baca langsung Firestore dari akun non-peserta/anonim. | Akses non-peserta & unauthenticated ditolak di service layer maupun Firestore Security Rules. | Melempar `AuthorizationError` dan `PERMISSION_DENIED` di Firestore Rules live. | **PASS** |
| TC-05 | Privasi Data Mahasiswa (Tanpa NIM) | Memastikan NIM tidak disimpan di koleksi publik `student_profiles` dan ditolak Rules | Inspeksi halaman publik & admin serta percobaan penulisan field `nim` ke Firestore. | Tidak ada label/field NIM di UI maupun dokumen Firestore; Firestore Rules menolak `nim`. | Tidak ditemukan NIM di UI/DB; Firestore Rules menolak penulisan `nim` (`PERMISSION_DENIED`). | **PASS** |
| TC-06 | Gate Verifikasi Mahasiswa untuk Layanan | Mahasiswa belum terverifikasi (`pending`/`unverified`) tidak dapat menerbitkan layanan | Login sebagai `fajar@demo.kampuskarya.id` (`pending`), uji `saveService()`, dan uji tulis langsung `services` di Firestore Rules. | UI menampilkan banner wajib verifikasi KTM & tombol nonaktif; service & Firestore Rules menolak pembuatan layanan. | Banner tampil, tombol `disabled`, `npm test` dan Firestore Rules menolak create `services` (`PERMISSION_DENIED`). | **PASS** |
| TC-07 | Katalog Nasional & Filter Provinsi/Keahlian | Pencarian universitas/keahlian dan filter 38 provinsi di `/katalog` | Buka `/katalog` produksi, filter `"Jawa Timur"`, `"Sulawesi Selatan"`, cari `"Brawijaya"` & `"Logo"`, lalu reset. | Filter provinsi & pencarian akurat menampilkan layanan lintas perguruan tinggi Indonesia. | `"Jawa Timur"` -> 3 layanan (UB); `"Sulawesi Selatan"` -> 3 layanan (Unhas); reset -> 6 layanan. | **PASS** |
| TC-08 | Integritas Rating (Tanpa Rating Palsu) | Layanan tanpa ulasan tidak menampilkan bintang palsu | Periksa kartu layanan di `/katalog` dan detail layanan `/layanan/svc-2`. | Menampilkan teks `"Belum memiliki ulasan"`, bukan rating fiktif. | 5 layanan tanpa ulasan menampilkan `"Belum memiliki ulasan"`; `svc-1` menampilkan `"5.0 (1)"`. | **PASS** |
| TC-09 | Formulir Brief Kerja Standar (12 Field) | Validasi 12 field wajib dan penolakan tenggat masa lalu | Uji `orderBriefSchema` (`tests/validators.test.ts`) dan inspeksi brief pesanan di produksi. | Semua 12 field tervalidasi; tanggal masa lalu ditolak. | Lulus pada unit test dan tampil terstruktur pada detail pesanan produksi. | **PASS** |
| TC-10 | Alur Pesanan, Simulasi DP & Verifikasi Admin | Siklus pesan -> terima -> DP simulasi -> verifikasi -> pengerjaan -> revisi -> selesai -> ulasan | Jalankan `tests/workflow.test.ts` dan inspeksi detail pesanan UMKM & antrean pembayaran Admin di produksi. | Label **SIMULASI** jelas; revisi dibatasi kuota paket; ulasan duplikat ditolak; riwayat tercatat. | Lulus penuh pada automated workflow test dan terverifikasi pada halaman produksi. | **PASS** |
| TC-11 | State Machine Status Pesanan | Validasi 10 status pesanan & penolakan transisi dari status terminal | Jalankan `tests/order-status.test.ts` dan uji mutasi status terminal di Firestore Rules. | Transisi ilegal dan perubahan dari status terminal ditolak. | 3/3 test suite state machine lulus; Firestore Rules menolak mutasi status terminal. | **PASS** |
| TC-12 | Responsivitas Mobile, Build & Runtime Health | Cek viewport `375x812`, Lighthouse, `typecheck`, `test`, `build`, dan Vercel Runtime Errors | Audit mobile `/` & `/katalog` (`375x812`), cek Vercel runtime errors, jalankan `typecheck`, `test`, `build`. | 0 overflow horizontal, 0 console error, 0 runtime error, build & seluruh test lulus. | 0 console error, 0 runtime error, Lighthouse Best Practices/SEO 100 & A11y 98, `typecheck`, `test` 16/16, `build` 42 rute exit code 0. | **PASS** |

---

## Bagian A.2 — Hasil Pengujian Keamanan Upload & Akses Dokumen (`SEC-01` – `SEC-14`)

**Lingkungan Uji:**
- **Unit & Handler Security Tests:** `npm test` (`tests/upload-security.test.ts`, 16/16 lulus).
- **Firebase Emulator Suite Terisolasi (`demo-kampuskarya`):** `firebase emulators:exec --only auth,firestore,storage "npx tsx scripts/test-upload-security-emulator.ts"` (JDK 25, Auth + Firestore + Storage Emulators; **16/16 PASS, 0 FAIL**). Detail audit lengkap tersedia pada [docs/SECURITY_UPLOAD_AUDIT.md](./SECURITY_UPLOAD_AUDIT.md).

| Test ID | Skenario Keamanan | Metode Pengujian Nyata | Hasil yang Diharapkan | Hasil Aktual | Status |
| --- | --- | --- | --- | --- | :---: |
| SEC-01 | Pengguna tanpa login mengunggah file | `tests/upload-security.test.ts` + Firebase Auth/Firestore/Storage Emulators | Ditolak (`401` / Storage `DENIED`) | `/api/upload` mengembalikan `HTTP 401`; Storage Rules menolak (`DENIED`). | **PASS** |
| SEC-02 | Pengguna tanpa login membuka dokumen privat | `tests/upload-security.test.ts` + Firebase Emulators | Ditolak (`401` / Storage `DENIED`) | `/api/files/[id]` mengembalikan `HTTP 401`; Storage Rules menolak (`DENIED`). | **PASS** |
| SEC-03 | UMKM mengakses pesanan/dokumen UMKM lain | `tests/upload-security.test.ts` + Firebase Emulators (`umkm-2` baca dokumen `umkm-1`) | Ditolak (`403` / Storage `DENIED`) | `/api/files/[id]` mengembalikan `HTTP 403`; Storage Rules menolak (`DENIED`). | **PASS** |
| SEC-04 | Mahasiswa mengakses pesanan mahasiswa lain | `tests/upload-security.test.ts` + Firebase Emulators (`stu-2` upload/download pesanan `stu-1`) | Ditolak (`403` / Storage `DENIED`) | Upload & download `/api/upload` & `/api/files/[id]` mengembalikan `HTTP 403`; Storage Rules menolak. | **PASS** |
| SEC-05 | Pengguna mengunggah bukti pembayaran pesanan orang lain | `tests/upload-security.test.ts` + Firebase Emulators (`umkm-2` & `stu-1` pada pesanan `umkm-1`) | Ditolak (`403` / Storage `DENIED`) | Kedua percobaan mengembalikan `HTTP 403`; Storage Rules menolak. | **PASS** |
| SEC-06 | UMKM mengunggah hasil pekerjaan mahasiswa | `tests/upload-security.test.ts` + Firebase Emulators (`umkm-1` unggah `order_deliverable`) | Ditolak (`403` / Storage `DENIED`) | `/api/upload` mengembalikan `HTTP 403`; Storage Rules menolak. | **PASS** |
| SEC-07 | Mahasiswa mengunggah hasil pekerjaan untuk pesanan miliknya | `tests/upload-security.test.ts` + Firebase Emulators (`stu-1` saat `in_progress`, ditolak saat `waiting_dp_proof`) | Diizinkan sesuai status pesanan | `in_progress` -> `HTTP 200` (disimpan privat); status tidak sah -> `HTTP 409`; Storage Rules lulus. | **PASS** |
| SEC-08 | UMKM mengunggah bukti pembayaran pesanan miliknya | `tests/upload-security.test.ts` + Firebase Emulators (`umkm-1` saat `waiting_dp_proof`, ditolak saat `completed`) | Diizinkan sesuai status pesanan | `waiting_dp_proof` -> `HTTP 200` (disimpan privat); status tidak sah -> `HTTP 409`; Storage Rules lulus. | **PASS** |
| SEC-09 | Admin mengakses dokumen untuk verifikasi | `tests/upload-security.test.ts` + Firebase Emulators (`admin-1` akses KTM & bukti DP) | Diizinkan & tercatat di `admin_logs` | `HTTP 200` dengan header privat & `admin_logs` mencatat `access_private_file`; Storage Rules mengizinkan Admin. | **PASS** |
| SEC-10 | Mengakses URL Private Vercel Blob tanpa izin | Unit test fail-closed (`503` tanpa fallback publik) + pemeriksaan non-eksposur URL privat; **uji HTTP langsung ke URL live `kampuskarya-private` belum dijalankan** karena token `PRIVATE_BLOB_READ_WRITE_TOKEN` belum dihubungkan di Vercel/lokal. | Ditolak (`401`/`403`) | Fail-closed & blokir eksposur URL lulus di unit test; verifikasi HTTP langsung terhadap URL live Private Blob menunggu koneksi token `PRIVATE_BLOB_READ_WRITE_TOKEN`. | **PENDING LIVE** |
| SEC-11 | Mengunggah file dengan MIME type tidak sesuai / SVG / spoofing | `tests/upload-security.test.ts` + Firebase Emulators (SVG XSS, HTML berkedok `.png`, PDF berkedok `.png`) | Ditolak (`400` / Storage `DENIED`) | Seluruh percobaan ditolak oleh validasi magic bytes (`HTTP 400`) dan Storage Rules (`DENIED`). | **PASS** |
| SEC-12 | Mengunggah file melebihi batas ukuran | `tests/upload-security.test.ts` + Firebase Emulators (avatar 2,1–2,2 MB > batas 2 MB) | Ditolak (`413`) | `/api/upload` mengembalikan `HTTP 413`. | **PASS** |
| SEC-13 | Manipulasi UID, role, folder, `orderId`, akun suspended, & baca langsung `private_files` | `tests/upload-security.test.ts` + Firebase Emulators (`uid`/`folder` palsu diabaikan, `../` ditolak, `suspended` ditolak, `private_files` client read ditolak) | Ditolak / diabaikan server | Path tetap mengikat UID token; traversal `400`; URL eksternal `400`; akun suspended `403`; Firestore client read `private_files` -> `PERMISSION_DENIED`. | **PASS** |
| SEC-14 | Pengguna mengakses dokumen KTM pengguna lain | `tests/upload-security.test.ts` + Firebase Emulators (`stu-2` & `umkm-1` akses KTM `stu-1`) | Ditolak (`403` / Storage `DENIED`) | `stu-2=403`, `umkm-1=403`, pemilik=`200`, Admin=`200`; Storage Rules lulus. | **PASS** |

---

## Bagian B — Template User Acceptance Testing (UAT) Calon Pengguna

> **Status:** *Belum dilaksanakan.* Tabel di bawah disiapkan untuk dokumentasi pengujian lapangan bersama calon pengguna UMKM dan Mahasiswa dari berbagai perguruan tinggi serta daerah di Indonesia.

| UAT ID | Peran Penguji | Skenario Pengujian Lapangan | Hasil yang Diharapkan | Hasil Aktual | Status |
| --- | --- | --- | --- | --- | :---: |
| UAT-01 | UMKM | Mendaftar akun baru (termasuk lokasi kota/provinsi), mencari jasa di katalog, dan mengirim brief pesanan | UMKM dapat memahami paket harga tetap dan mengisi brief tanpa kebingungan | *(Diisi setelah pengujian pengguna)* | *Pending* |
| UAT-02 | UMKM | Mengunggah bukti DP simulasi, meminta revisi, dan memberi ulasan | UMKM memahami bahwa DP bersifat simulasi dan batas revisi sesuai paket | *(Diisi setelah pengujian pengguna)* | *Pending* |
| UAT-03 | Mahasiswa | Melengkapi profil perguruan tinggi & lokasi, mengajukan verifikasi KTM, membuat paket layanan setelah terverifikasi, dan mengunggah hasil | Mahasiswa dapat mengelola layanan, melihat brief, dan mengirim hasil kerja dengan lancar | *(Diisi setelah pengujian pengguna)* | *Pending* |
