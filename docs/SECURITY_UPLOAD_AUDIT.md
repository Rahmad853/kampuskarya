# Audit & Perbaikan Keamanan Upload & Akses File — KampusKarya

Dokumen ini mencatat hasil audit keamanan sistem unggah/unduh file KampusKarya, perbaikan yang diterapkan langsung pada source code, pemisahan penyimpanan publik dan privat, hasil pengujian nyata (`SEC-01`–`SEC-14`), audit file lama, serta konfigurasi manual yang diperlukan pada Vercel/Firebase.

---

## 1. Celah Keamanan yang Ditemukan pada Audit Awal

1. **Tidak ada verifikasi kepemilikan pesanan pada `/api/upload`:** Endpoint sebelumnya hanya memeriksa pola regex `orders/{orderId}/(payment-proof|deliverables|revisions)` tanpa membaca `orders/{orderId}` di Firestore. Siapa pun yang login dan mengetahui `orderId` dapat mengunggah ke folder pesanan milik pengguna lain.
2. **Verifikasi token belum memakai Firebase Admin SDK & tidak memeriksa status/role akun:** Autentikasi sebelumnya menggunakan REST `accounts:lookup` tanpa memeriksa `users/{uid}.status == "active"` (akun `suspended` tetap lolos) dan tanpa memeriksa peran (`umkm` / `student` / `admin`) dari Firestore.
3. **Seluruh file diunggah ke Vercel Blob dengan `access: "public"`:** Dokumen sensitif (KTM mahasiswa, bukti pembayaran DP simulasi, lampiran brief, hasil pekerjaan, dan lampiran revisi) sebelumnya disimpan di Public Blob Store (`kampuskarya-uploads`) dengan URL publik permanen.
4. **Fallback tidak aman ke Firebase Storage publik:** Ketika `/api/upload` mengembalikan `503`, client `firebase-backend.ts` otomatis melakukan fallback ke Firebase Storage dengan `getDownloadURL()`.
5. **`storage.rules` terlalu longgar:** Aturan `match /orders/{orderId}/{folder}/{fileName}` sebelumnya mengizinkan `allow read: if isSignedIn();` dan `allow write: if isSignedIn()` untuk semua pengguna login tanpa memeriksa `umkmId`/`studentId`, role, atau status pesanan.
6. **Validasi file rentan spoofing & Stored XSS:** Endpoint sebelumnya mempercayai `file.type` dan nama folder dari client, tidak memeriksa magic bytes biner file, serta mengizinkan `image/svg+xml`.
7. **Lampiran brief diunggah ke folder user tanpa ikatan akses pesanan:** Referensi brief sebelumnya diunggah ke `users/{uid}/references` (publik) alih-alih penyimpanan privat terotorisasi.

---

## 2. Kategorisasi & Pemisahan Penyimpanan (Publik vs Privat)

| Kategori | `purpose` | Role Diizinkan | Format & Batas | Penyimpanan | Akses Baca |
| --- | --- | --- | --- | --- | --- |
| **Publik** | `student_avatar` | `student` | JPG, PNG, WebP (≤ 2 MB) | Public Vercel Blob (`kampuskarya-uploads`) | Pengunjung publik |
| **Publik** | `umkm_logo` | `umkm` | JPG, PNG, WebP (≤ 2 MB) | Public Vercel Blob (`kampuskarya-uploads`) | Pengunjung publik |
| **Publik** | `service_media` | `student` *(terverifikasi)* | JPG, PNG, WebP (≤ 4,5 MB) | Public Vercel Blob (`kampuskarya-uploads`) | Pengunjung publik |
| **Publik** | `portfolio_media` | `student` | JPG, PNG, WebP (≤ 4,5 MB) | Public Vercel Blob (`kampuskarya-uploads`) | Pengunjung publik |
| **Privat** | `student_ktm` | `student` | JPG, PNG, WebP, PDF (≤ 4,5 MB) | Private Vercel Blob (`kampuskarya-private`) + `/api/files/[id]` | Pemilik mahasiswa & Admin |
| **Privat** | `order_brief_reference` | `umkm` | JPG, PNG, WebP, PDF (≤ 4,5 MB) | Private Vercel Blob (`kampuskarya-private`) + `/api/files/[id]` | UMKM pemilik, Mahasiswa peserta brief terkait, & Admin |
| **Privat** | `order_payment_proof` | `umkm` *(status `waiting_dp_proof`)* | JPG, PNG, WebP, PDF (≤ 4,5 MB) | Private Vercel Blob (`kampuskarya-private`) + `/api/files/[id]` | UMKM pemilik pesanan & Admin |
| **Privat** | `order_deliverable` | `student` *(status `in_progress` / `revision_requested`)* | JPG, PNG, WebP, PDF, ZIP (≤ 4,5 MB) | Private Vercel Blob (`kampuskarya-private`) + `/api/files/[id]` | Mahasiswa ditugaskan, UMKM pemesan, & Admin |
| **Privat** | `order_revision` | `umkm` *(status `submitted_for_review` & kuota tersisa)* | JPG, PNG, WebP, PDF (≤ 4,5 MB) | Private Vercel Blob (`kampuskarya-private`) + `/api/files/[id]` | UMKM pemesan, Mahasiswa ditugaskan, & Admin |

**Kebijakan Fail-Closed:** Jika `PRIVATE_BLOB_READ_WRITE_TOKEN` (atau `PRIVATE_BLOB_STORE_ID` + OIDC) maupun kredensial server Firebase Admin SDK belum tersedia, server mengembalikan HTTP `503` dan **tidak pernah melakukan fallback ke penyimpanan publik**.

---

## 3. Mekanisme Upload & Download Setelah Perbaikan

### Alur Upload (`POST /api/upload`)
1. Client mengirim `multipart/form-data` berisi `file`, `purpose`, dan (bila terkait pesanan) `orderId`, disertai header `Authorization: Bearer <Firebase ID Token>`. Client **tidak lagi mengirimkan `folder` atau `uid`**.
2. Server memverifikasi token menggunakan **Firebase Admin SDK** (`verifyIdToken(token, checkRevoked)`), mengambil `uid` mutlak dari klaim token terverifikasi, lalu membaca `users/{uid}` di Firestore untuk memastikan `status == "active"` dan memvalidasi `role`.
3. Server memeriksa otorisasi:
   - Role harus sesuai `UPLOAD_POLICY[purpose]`.
   - `service_media` memeriksa `student_profiles/{uid}.verificationStatus == "verified"`.
   - Dokumen pesanan membaca `orders/{orderId}` di Firestore, memeriksa kepemilikan (`umkmId == uid` atau `studentId == uid`) dan status pesanan yang sah (serta kuota revisi untuk `order_revision`).
4. Server memeriksa isi biner file (`validateUploadedBuffer`): menolak file kosong, batas ukuran per-kategori, ekstensi terlarang (`.svg`, `.html`, `.js`, `.php`, `.exe`, dll.), **magic bytes** (`FF D8 FF`, `89 50 4E 47`, `RIFF..WEBP`, `%PDF-`, `PK\x03\x04`), konsistensi MIME & ekstensi, serta sanitasi nama file bebas path traversal.
5. Server menentukan path penyimpanan kanonis:
   - **Publik:** diunggah ke Public Blob Store (`access: "public"`), mengembalikan URL publik.
   - **Privat:** diunggah ke Private Blob Store (`access: "private"`, `PRIVATE_BLOB_READ_WRITE_TOKEN`), mencatat metadata (`ownerId`, `orderId`, `blobPathname`, `sha256`, `contentType`) ke koleksi server-only Firestore `private_files/{fileId}` (yang diblokir total bagi client di `firestore.rules`), dan hanya mengembalikan `/api/files/{fileId}` (URL Private Blob tidak pernah terekspos ke client).

### Alur Download & Pratinjau Privat (`GET /api/files/[id]`)
1. Endpoint memvalidasi format `id` secara ketat (menolak path traversal maupun URL eksternal).
2. Server memverifikasi Firebase ID Token, `role`, dan `status == "active"` melalui Firebase Admin SDK.
3. Server mengambil metadata `private_files/{id}` dan relasi `orders/{orderId}` (serta `order_briefs/{orderId}` untuk `order_brief_reference`), lalu mengevaluasi `authorizeDownload()`.
4. Bila pemanggil adalah `admin`, server mencatat jejak audit `access_private_file` ke koleksi `admin_logs`.
5. Server melakukan streaming langsung dari Private Blob Store (`get(blobPathname, { access: "private", useCache: false })`) dengan header keamanan ketat:
   - `Content-Type` sesuai MIME terverifikasi magic bytes
   - `Content-Disposition` aman (`attachment` paksa untuk ZIP atau `?download=1`, `inline` hanya untuk JPG/PNG/WebP/PDF)
   - `X-Content-Type-Options: nosniff`
   - `Cache-Control: private, no-store, no-cache, must-revalidate`
   - `Referrer-Policy: no-referrer`
   - `Content-Security-Policy: default-src 'none'; sandbox`
6. Di sisi UI, komponen `PrivateImage` dan `PrivateFileLink` (`src/components/ui/PrivateFileView.tsx`) mengambil file privat menggunakan header `Authorization: Bearer <idToken>` lalu membuat `ObjectURL` sementara di memori browser (tanpa menaruh token di URL query).

---

## 4. Daftar File Source Code yang Ditambahkan / Diubah

- **Keamanan Server & Kebijakan Upload:**
  - `src/lib/upload-policy.ts` *(baru)* — pemisahan purpose publik vs privat, role, status pesanan, MIME, ukuran.
  - `src/lib/server/file-validation.ts` *(baru)* — pemeriksaan magic bytes, blokir SVG/skrip aktif, validasi ekstensi & MIME, sanitasi nama file, SHA-256.
  - `src/lib/server/firebase-admin.ts` *(baru)* — inisialisasi Firebase Admin SDK server-only (tanpa `NEXT_PUBLIC_*`).
  - `src/lib/server/auth.ts` *(baru)* — verifikasi ID token + validasi role & akun aktif Firestore.
  - `src/lib/server/storage-authz.ts` *(baru)* — aturan otorisasi upload & download berbasis kepemilikan pesanan, role, dan status.
  - `src/lib/server/blob-storage.ts` *(baru)* — adapter terpisah Public vs Private Vercel Blob (`@vercel/blob` v3.0.1), fail-closed tanpa fallback publik.
  - `src/lib/server/upload-handlers.ts` *(baru)* — handler terpadu upload & download privat + audit log Admin.
  - `src/app/api/upload/route.ts` *(diperbarui)* — endpoint upload aman.
  - `src/app/api/files/[id]/route.ts` *(baru)* — endpoint download privat terautentikasi.
- **Rules & Konfigurasi:**
  - `storage.rules` *(diperbarui)* — pemeriksaan kepemilikan pesanan via `firestore.get()`, pemisahan publik/privat, tolak SVG, default deny.
  - `firestore.rules` *(diperbarui & di-deploy)* — kunci total `private_files/{fileId}` (`allow read, write: if false`).
  - `package.json`, `.env.example`, `firebase.json` *(diperbarui)*.
- **Adapter, Tipe, Validator, & UI Dashboard:**
  - `src/types/index.ts`, `src/lib/validators.ts`, `src/data/types.ts`, `src/data/firebase/firebase-backend.ts`, `src/data/demo/demo-backend.ts`.
  - `src/components/ui/PrivateFileView.tsx` *(baru)*, `src/components/ui/FileUpload.tsx`, `src/components/features/OrderDetailShared.tsx`.
  - Seluruh halaman upload & inspeksi dokumen: `dashboard/mahasiswa/profil`, `dashboard/umkm/profil`, `dashboard/mahasiswa/layanan`, `dashboard/mahasiswa/portofolio`, `dashboard/umkm/pesanan/baru`, `dashboard/umkm/pesanan/[id]`, `dashboard/mahasiswa/pesanan/[id]`, `dashboard/mahasiswa/upload`, `dashboard/admin/verifikasi`, `dashboard/admin/pembayaran`, `dashboard/umkm/pembayaran`.
- **Pengujian Otomatis:**
  - `tests/upload-security.test.ts` *(baru)* — pengujian otomatis skenario `SEC-01`–`SEC-14`.
  - `scripts/test-upload-security-emulator.ts` *(baru)* — integrasi real Firebase Auth, Firestore, dan Storage Emulators.

---

## 5. Audit File Lama (Firestore & Public Vercel Blob)

Audit langsung terhadap seluruh 9 koleksi penyimpanan referensi file di Firestore produksi (`kampuskarya-mvp-853`) menemukan:
- **0 dokumen pengguna sungguhan** yang memiliki URL `*.public.blob.vercel-storage.com` untuk KTM, bukti pembayaran, brief, hasil kerja, atau revisi.
- Seluruh **34 referensi file** yang saat ini ada di Firestore (`users`, `services`, `portfolios`, `payment_simulations`, `deliverables`) merupakan dokumen `isDemo: true` yang menunjuk ke aset statis lokal `/demo/...` (seperti `/demo/ktm-simulasi.svg`, `/demo/bukti-dp-simulasi.svg`, `/demo/svc-*.jpg`).
- Pada Public Vercel Blob Store `kampuskarya-uploads` (`store_HHwrKOnSe95yjdJS`), tercatat `count: 2` objek total `size: 136 byte` (2 berkas PNG uji 1×1 piksel dari pengujian upload otomatis sebelumnya; tidak tertaut ke dokumen pengguna mana pun di Firestore). File uji tersebut dapat dihapus manual melalui Vercel Dashboard → Storage → `kampuskarya-uploads` setelah Anda memverifikasinya.
- Karena belum ada dokumen sensitif milik pengguna nyata yang tersimpan di Public Blob, **tidak ada file pengguna yang perlu dimigrasikan saat ini**. Apabila ke depan ditemukan file lama di Public Blob, gunakan prosedur aman: salin ke `kampuskarya-private` → verifikasi integritas & buat metadata `private_files/{id}` → perbarui URL di Firestore menjadi `/api/files/{id}` → pastikan akses peserta sah berhasil → barulah hapus objek publik lama setelah persetujuan.

---

## 6. Konfigurasi Manual yang Diperlukan di Vercel & Firebase

Private Vercel Blob Store **`kampuskarya-private`** (`store_M9ChcWr9yMc74NyH`, region `sin1`, `access: "private"`) sudah dibuat pada tim Vercel Anda. Sebelum fitur unggah/unduh privat aktif penuh di produksi (`https://kampuskarya.vercel.app`), tambahkan variabel server-only berikut di **Vercel Dashboard → Project `kampuskarya` → Settings → Environment Variables** (target: `Production`, `Preview`, `Development`; **JANGAN** gunakan awalan `NEXT_PUBLIC_`):

1. **Hubungkan Private Blob Store (`PRIVATE_BLOB_READ_WRITE_TOKEN`):**
   - Buka **Vercel Dashboard → Storage → `kampuskarya-private` → Connect Project → `kampuskarya`**.
   - Isi **Custom Prefix** dengan **`PRIVATE_BLOB`** (agar membuat `PRIVATE_BLOB_READ_WRITE_TOKEN` tanpa menimpa `BLOB_READ_WRITE_TOKEN` milik store publik `kampuskarya-uploads`).
2. **Tambahkan Kredensial Firebase Admin SDK (tipe Sensitive/Encrypted):**
   - Ambil nilai dari file Service Account JSON Firebase project `kampuskarya-mvp-853` (`Firebase Console → Project settings → Service accounts`):
     - `FIREBASE_PROJECT_ID` = `kampuskarya-mvp-853`
     - `FIREBASE_CLIENT_EMAIL` = nilai `client_email`
     - `FIREBASE_PRIVATE_KEY` = nilai `private_key` (pertahankan `\n` atau tempel utuh dari baris `-----BEGIN PRIVATE KEY-----` sampai `-----END PRIVATE KEY-----`)
3. **Redeploy Produksi Vercel:** Setelah variabel di atas tersimpan, lakukan **Redeploy** pada deployment terbaru di Vercel agar Serverless Functions memuat variabel baru.
4. **Opsional — Firebase Storage (`storage.rules`):** Project `kampuskarya-mvp-853` saat ini memakai paket Spark (gratis) sehingga Firebase Storage belum aktif. Jika suatu saat Anda upgrade ke paket **Blaze** dan mengaktifkan Firebase Storage, jalankan `firebase deploy --only storage --project kampuskarya-mvp-853` untuk menerbitkan `storage.rules` yang sudah diperkeras.

---

## 7. Ringkasan Hasil Pengujian Nyata (`SEC-01` – `SEC-14`)

- **`npm run typecheck`:** PASS (0 error).
- **`npm test` (`tests/*.test.ts`):** PASS (**16/16** lulus, termasuk seluruh unit/handler security tests).
- **`npm run build`:** PASS (**42 rute**, termasuk `/api/upload` & `/api/files/[id]`).
- **Firebase Emulator Suite (`auth`, `firestore`, `storage` — terisolasi pada `demo-kampuskarya`):** **16/16 PASS, 0 FAIL** (verifikasi real Firebase Admin SDK `verifyIdToken`, `firestore.rules`, dan `storage.rules` cross-service `firestore.get()`).
- **Yang belum diuji live di jaringan produksi:**
  - `SEC-10` (fetch HTTP langsung ke URL live Private Vercel Blob `kampuskarya-private`) dan uji upload/download end-to-end langsung di `https://kampuskarya.vercel.app` **belum dijalankan secara live** karena `PRIVATE_BLOB_READ_WRITE_TOKEN` dan kredensial server Firebase Admin SDK belum dipasang di Vercel Environment Variables. Setelah Anda menambahkan variabel tersebut dan redeploy, skenario `SEC-10` live dapat langsung diverifikasi (termasuk dengan `PRIVATE_BLOB_READ_WRITE_TOKEN=...` di `scripts/test-upload-security-emulator.ts`).
