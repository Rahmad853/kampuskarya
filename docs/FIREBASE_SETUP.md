# Panduan Konfigurasi Firebase — KampusKarya

Secara default, jika `.env.local` belum diisi, KampusKarya berjalan dalam **Mode DEMO Lokal** (`localStorage`). Untuk beralih ke **Firebase** (Firebase Authentication, Cloud Firestore, dan Firebase Storage), ikuti langkah berikut.

## 1. Buat Proyek Firebase
1. Buka [Firebase Console](https://console.firebase.google.com/) dan buat proyek baru (mis. `kampuskarya-mvp`).
2. Tambahkan **Web App** pada Project Settings → Your apps → Web (`</>`).
3. Salin nilai konfigurasi `apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, dan `appId`.

## 2. Aktifkan Layanan Firebase
1. **Authentication:** Aktifkan metode sign-in **Email/Password**.
2. **Cloud Firestore:** Buat database Firestore (pilih region terdekat, mis. `asia-southeast2` Jakarta atau `asia-southeast1` Singapore).
3. **Firebase Storage:** Aktifkan Storage bucket default.

## 3. Konfigurasi `.env.local`
Salin `.env.example` menjadi `.env.local` di root proyek (file `.env.local` sudah diabaikan oleh `.gitignore` — jangan pernah commit file ini):

```env
NEXT_PUBLIC_APP_MODE=firebase
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
```

> **Keamanan Kredensial:** Nilai `NEXT_PUBLIC_FIREBASE_*` adalah identifier klien web yang memang bersifat publik. Keamanan data dijaga sepenuhnya oleh **Firestore Security Rules** (`firestore.rules`) dan **Storage Rules** (`storage.rules`). Jangan pernah meletakkan Service Account JSON atau private key di dalam `src/` atau variabel `NEXT_PUBLIC_*`.

## 4. Deploy Security Rules
Pasang Firebase CLI (jika belum ada) lalu deploy rules:

```bash
npx firebase-tools login
npx firebase-tools use <PROJECT_ID_ANDA>
npx firebase-tools deploy --only firestore:rules,firestore:indexes,storage
```

## 5. Bootstrap Akun Admin & Kategori Awal
Pengguna tidak dapat mendaftar sendiri sebagai `admin` melalui halaman Register (diblokir di UI, validator, dan `firestore.rules`). Gunakan script seed resmi berikut:

1. Unduh file Service Account JSON dari Firebase Console → Project Settings → Service Accounts → Generate new private key. Simpan di luar repository proyek.
2. Jalankan di terminal (PowerShell):

```powershell
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\ke\service-account.json"
$env:SEED_ADMIN_EMAIL="admin@kampuskarya.id"
$env:SEED_ADMIN_PASSWORD="GantiPasswordKuatMin8Karakter"
npm run seed:firebase
```

Jika ingin sekaligus menyemai data contoh berlabel **DEMO** ke proyek Firebase staging/pengujian:

```powershell
npm run seed:firebase -- --demo
```

## 6. Jalankan Aplikasi
```bash
npm run dev
```
Banner kuning Mode DEMO akan otomatis hilang ketika aplikasi terhubung ke Firebase.
