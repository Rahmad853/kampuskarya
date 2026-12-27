# 14 — Skrip Presentasi, Skenario Live Demo & Antisipasi Q&A Demo Day — KampusKarya

> **Acara:** Presentasi Akhir / Demo Day Mata Kuliah Manajemen Proyek Sistem Informasi (MPSI)  
> **Proyek:** KampusKarya — *Digital Service Marketplace* Mahasiswa & UMKM  
> **Aplikasi Live:** `https://kampuskarya.vercel.app/`  
> **Pitch Deck Final (11 Slide):** `https://docs.google.com/presentation/d/1BZA7g8nQl543vmEOhUdBg7wKdqdJnk9Jqo30zBqV4Mw/edit`  
> **Google Form UAT & Validasi A2:** `https://docs.google.com/forms/d/e/1FAIpQLSdA8Tfi9eXH9AhYtFH9MGdSMqnfcGloBYoD1EIyTifB-1SCUQ/viewform`  
> **Target Waktu Presentasi:** **± 11–12 menit** (**8,5 menit** Pitch Deck 11 Slide + **3 menit** Live Demo), dilanjutkan sesi Tanya Jawab dosen/penguji.

---

## 1. Pembagian Peran & Alokasi Waktu 5 Anggota Tim

Sesuai Surat Tugas `001/ST-MPSI/FST-UINAM/XII/2026`, seluruh 5 anggota tim mendapatkan porsi bicara dan tanggung jawab panggung yang seimbang:

| Anggota Tim | NIM | Peran Proyek | Tanggung Jawab Demo Day | Estimasi Durasi |
| --- | :---: | --- | --- | :---: |
| **Abd. Rahmad** | `60900125005` | Project Manager (PM) | Pembukaan (**Slide 1**), Kelayakan Bisnis (**Slide 9**), Manajemen Proyek & CRF (**Slide 10**), Roadmap & Penutup (**Slide 11**) | ~2 menit 45 detik |
| **Rahmat Ubaidillah** | `60900125020` | System Analyst (SA) | Masalah & Validasi 10 Wawancara (**Slide 2**), Model Bisnis & TAM–SAM–SOM (**Slide 8**) | ~1 menit 45 detik |
| **Sabda Makkatutu** | `60900125019` | UI/UX & User Researcher | Target Pengguna / Persona (**Slide 3**), Solusi 3 Pilar MVP (**Slide 4**) | ~1 menit 45 detik |
| **Rahmat Nur** | `60900123007` | Developer | Showcase Produk Live (**Slide 5**), Arsitektur & Keamanan (**Slide 6**), serta **Operator Live Demo** `kampuskarya.vercel.app` | ~2 menit 15 detik + 3 menit Demo |
| **Muh. Nur Fadillah** | `60900125017` | QA & Dokumentator | Hasil Pengujian Berlapis & Perbaikan `97eddbe` (**Slide 7**), **Penjaga Waktu (*Timekeeper*)**, & kendali pindah slide | ~1 menit |

---

## 2. Naskah Bicara Lengkap per Slide (Slide 1 – Slide 11)

*Tips penyampaian: bicara tenang dan jelas, jangan membaca teks layar kata demi kata — fokus pada angka bukti dan alur cerita. Gunakan kalimat transisi estafet agar perpindahan antar-pembicara mulus.*

### Slide 1 — Cover: KampusKarya *(Abd. Rahmad — 30 detik)*
> "Assalamu’alaikum warahmatullahi wabarakatuh. Yang terhormat Bapak Reza Maulana, S.Kom., M.T. selaku dosen pengampu dan Pemilik Proyek, serta rekan-rekan sekalian. Kami dari **Kelompok MPSI Grup A** Jurusan Sistem Informasi FST UIN Alauddin Makassar mempersembahkan **KampusKarya** — platform *digital service marketplace* yang menghubungkan mahasiswa berketerampilan digital dengan pelaku UMKM. Aplikasi MVP kami sudah aktif dan dapat diakses langsung di `kampuskarya.vercel.app`. Untuk memahami mengapa kami membangun platform ini, silakan rekan saya Rahmat Ubaidillah memaparkan temuan masalah lapangan."

### Slide 2 — Masalah Nyata & Validasi Lapangan *(Rahmat Ubaidillah — 60 detik)*
> "Terima kasih. Pada Checkpoint 1 dan 2, kami tidak berasumsi di atas kertas — kami melakukan **10 wawancara tatap muka langsung** di sekitar Kampus Samata terhadap 5 pelaku UMKM dan 5 mahasiswa. Hasilnya, **8 dari 10 responden** merasakan masalah nyata ini.  
> Di sisi UMKM, mereka butuh 3 sampai 5 materi promosi digital setiap bulan seperti daftar menu dan poster promo, namun harus menunggu **7 hingga 14 hari** karena sulit menemukan jasa yang terjangkau dan terpercaya. Di sisi lain, mahasiswa sebenarnya punya keterampilan desain dan waktu luang 5–8 jam per minggu, tetapi hanya mendapat **0 sampai 1 proyek per semester** karena kalah bersaing rating di platform besar dan takut revisi tanpa batas.  
> Dari enam asumsi awal, lima asumsi terbukti kuat, sedangkan Asumsi A2 tentang harga wajar UMKM — di mana 3 dari 5 UMKM meminta harga ramah kantin — kami jawab langsung lewat iterasi paket mikro **Rp35.000 hingga Rp150.000**. Berikutnya, Sabda akan menjelaskan profil pengguna dan solusi kami."

### Slide 3 — Target Pengguna / Persona *(Sabda Makkatutu — 45 detik)*
> "Dari hasil wawancara tersebut, kami merumuskan dua persona utama. Pertama, **Pak Hendra**, 38 tahun, pemilik warung makan di sekitar kantin kampus yang butuh desain menu dan poster promosi cepat dengan harga jelas serta alur pesan sederhana lewat ponsel. Kedua, **Fajar Pratama**, 20 tahun, mahasiswa Sistem Informasi semester 3 sampai 5 yang mahir desain dan ingin membangun portofolio nyata serta penghasilan tambahan, asalkan brief kerjanya jelas dan batas revisinya terukur."

### Slide 4 — Solusi & Nilai Utama KampusKarya *(Sabda Makkatutu — 60 detik)*
> "Untuk mempertemukan kedua kebutuhan tersebut, **KampusKarya** dibangun di atas tiga pilar utama:  
> Pertama, **katalog mahasiswa terverifikasi KTM** dengan paket harga tetap yang transparan mulai Rp35.000 hingga Rp150.000.  
> Kedua, **Formulir Brief Kerja Standar 12 poin** dan **batas revisi terukur** antara 0 sampai 5 kali yang dikunci langsung oleh sistem sehingga mencegah *scope creep*.  
> Ketiga, **pembayaran DP bertahap yang diverifikasi manual oleh Admin** sebelum pengerjaan dimulai, dilengkapi riwayat status transparan, ulasan asli dari pesanan selesai, dan mesin komisi berbasis keberhasilan.  
> Bagaimana bentuk nyata produknya? Silakan Rahmat Nur menampilkan aplikasi live dan arsitekturnya."

### Slide 5 — Showcase Produk Live *(Rahmat Nur — 60–90 detik)*
> "Terima kasih, Sabda. Pada layar ini Bapak dan rekan-rekan melihat tangkapan layar asli dari versi produksi `https://kampuskarya.vercel.app/`. Aplikasi ini bukan sekadar prototipe statis, melainkan web responsif penuh dengan **47 rute halaman** dan **19 Server API** yang melayani tiga peran sekaligus: **UMKM**, **Mahasiswa**, dan **Admin**. Mulai dari eksplorasi katalog berbasis 8 kategori dan 38 provinsi, halaman detail paket harga tetap dengan brief 12 poin, hingga dashboard pelacakan pesanan dan ulasan. Sesaat lagi kita juga akan melakukan demo langsung."

### Slide 6 — Arsitektur Teknologi & Keamanan *(Rahmat Nur — 45 detik)*
> "Di balik layar, KampusKarya dibangun menggunakan **Next.js 16**, **React 19**, dan **TypeScript** yang di-deploy di Vercel, didukung **Firebase Authentication** (Email + Google Sign-In) dan **Firestore** berisi 20 koleksi yang dilindungi **827 baris Security Rules**.  
> Aspek privasi dan keamanan kami prioritaskan sesuai draf **UU PDP No. 27 Tahun 2022**: kami tidak menyimpan atau menampilkan NIM di profil publik. Foto KTM mahasiswa dan bukti transfer DP disimpan di **Vercel Blob Privat** yang hanya bisa diakses melalui proxy Server API `/api/files/[id]` dengan prinsip *fail-closed* — permintaan tanpa login otomatis ditolak dengan status `HTTP 401`. Untuk pembuktian kualitas pengujiannya, silakan Fadillah melanjutkan."

### Slide 7 — Hasil Pengujian Sistem & Iterasi Perbaikan *(Muh. Nur Fadillah — 60 detik)*
> "Sebagai QA, saya memastikan aplikasi diuji secara berlapis sebelum diserahkan. Pertama, pemeriksaan statis `typecheck` dan build produksi 66 rute lulus tanpa error. Kedua, **34 dari 34 unit test** logika bisnis lulus 100%. Ketiga, **3 suite pengujian keamanan di Firebase Emulator** — yaitu 17 uji upload keamanan, 12 uji pengerasan Firestore Rules, dan uji mesin komisi — seluruhnya lulus.  
> Keempat, kami menguji siklus transaksi nyata secara *end-to-end* langsung di `kampuskarya.vercel.app` dari publikasi jasa, pengisian brief 12 poin, unggah bukti DP privat, persetujuan Admin, pengiriman hasil v1, revisi hingga batas paket terkunci, penyelesaian pesanan, sampai pemberian ulasan bintang 5.  
> Dari uji produksi tersebut, kami menemukan label bernuansa simulasi yang berpotensi membingungkan UMKM, lalu langsung kami perbaiki pada **commit `97eddbe`** di 24 file menjadi label produksi *Pembayaran DP Bertahap (Verifikasi Manual Admin)* dan lulus pengujian ulang. Instrumen UAT 10 pengguna serta Google Form validasi harga A2 juga sudah dipublikasikan dan siap (*atau: sudah selesai diisi — sebutkan hasil aktual bila sudah terkumpul saat Demo Day*). Selanjutnya, Rahmat Ubaidillah akan memaparkan model bisnis dan ukuran pasarnya."

### Slide 8 — Model Bisnis & Ukuran Pasar *(Rahmat Ubaidillah — 45 detik)*
> "Model monetisasi KampusKarya adalah **Success-Based Commission**: **0% beban komisi bagi UMKM**, dan **10% dari nilai transaksi mahasiswa** yang hanya dipotong apabila pesanan benar-benar selesai — selama tahap pilot akademik di-set default `0%`.  
> Secara pasar, potensi Indonesia sangat besar dengan **59 hingga 65 juta UMKM** dan **10,75 juta mahasiswa aktif** menurut data Kemenkop UKM dan PDDikti. Namun kami masuk secara realistis melalui SOM Tahun 1 di klaster **UIN Alauddin Makassar Samata** dan 2 sampai 3 kampus sekitar Makassar dengan target **150 transaksi per bulan**. Bagaimana hitungan biaya dan kelayakannya? Saya kembalikan ke Rahmad."

### Slide 9 — Analisis Biaya, Pendapatan & Kelayakan Bisnis *(Abd. Rahmad — 60 detik)*
> "Dari sisi keuangan, seluruh pengembangan MVP akademik ini berada tepat dalam baseline anggaran **Rp650.000** karena infrastruktur cloud memanfaatkan Free Tier senilai **Rp0**.  
> Untuk fase operasional komersial pasca-kampus, kami menghitung biaya tetap realistis sebesar **Rp750.000 per bulan** — mencakup upgrade Vercel Pro, Firebase Blaze, domain `.id`, dan pemasaran lokal. Dengan rata-rata nilai pesanan **Rp85.000**, komisi 10%, dan margin kontribusi bersih **Rp7.500 per transaksi**, titik impas atau **BEP tercapai pada 100 transaksi per bulan** — bahkan di tahap pilot ringan cukup **30 transaksi per bulan**.  
> Pada skenario moderat Tahun 1 (150 transaksi/bulan), proyeksi GMV mencapai **Rp153 juta**, pendapatan platform **Rp15,3 juta**, laba bersih **Rp4,5 juta**, dengan **ROI sebesar +50%**, sehingga proyek ini layak secara teknis maupun bisnis."

### Slide 10 — Manajemen Proyek & Pengendalian Perubahan *(Abd. Rahmad — 45 detik)*
> "Seluruh proyek ini kami kelola secara disiplin selama **45 hari kalender** (02 Desember 2026 sampai 15 Januari 2027) dengan total **634 jam-orang** lintas 5 fase WBS. Setiap penyesuaian selama pengerjaan tidak dilakukan sembarangan, melainkan dicatat resmi melalui pengendalian perubahan: **`CRF-001`** untuk iterasi paket mikro dan **`CRF-002`** untuk penguatan keamanan privasi UU PDP, kesiapan nasional 38 provinsi, penyimpanan privat Vercel Blob, serta mesin komisi — tanpa menambah biaya maupun jadwal. Seluruh 11 dokumen kontrol dan penutupan MPSI mulai dari `CTRL-01` hingga `CLOS-04` telah kami lengkapi sesuai template resmi mata kuliah."

### Slide 11 — Roadmap, Tim & Pengantar Live Demo *(Abd. Rahmad — 30 detik)*
> "Ke depan pada Q1 hingga Q3 2027, roadmap kami dimulai dari finalisasi UAT dan pilot penuh di klaster UINAM Samata, integrasi *payment gateway* otomatis seperti Midtrans QRIS pada Q2, hingga ekspansi ke kampus-kampus Makassar.  
> Sebelum masuk ke sesi tanya jawab, izin kami tampilkan **live demo singkat selama 3 menit** langsung di `https://kampuskarya.vercel.app/` yang akan dipandu oleh Rahmat Nur. Silakan."

---

## 3. Skenario Live Demo 3 Menit (`https://kampuskarya.vercel.app/`)

**Operator:** Rahmat Nur (Developer) | **Narator pendamping:** Abd. Rahmad / Sabda Makkatutu

### Persiapan Wajib Sebelum Naik Panggung (H-1 / 15 Menit Sebelum Mulai)
1. Buka 2–3 tab siap pakai di browser sebelum presentasi dimulai:
   - **Tab 1:** `https://kampuskarya.vercel.app/` (Beranda)
   - **Tab 2:** `https://kampuskarya.vercel.app/katalog` (Katalog Layanan)
   - **Tab 3:** `https://docs.google.com/forms/d/e/1FAIpQLSdA8Tfi9eXH9AhYtFH9MGdSMqnfcGloBYoD1EIyTifB-1SCUQ/viewform` (jika dosen ingin melihat instrumen UAT live)
2. Pastikan minimal **1–2 layanan mahasiswa asli** (dari hasil UAT atau akun mahasiswa tim yang sudah diverifikasi Admin) sudah aktif di `/katalog` agar katalog terlihat hidup saat demo.
3. Siapkan 1 akun **UMKM** atau **Mahasiswa** yang siap login (atau sudah login di jendela Incognito terpisah) jika dosen meminta melihat dashboard transaksi atau panel Admin.
4. Matikan notifikasi pop-up Windows/WhatsApp Web agar layar presentasi bersih.

### Alur Klik Demo 3 Menit (6 Langkah Cepat)

| Menit | Halaman / Aksi | Poin yang Ditunjukkan ke Dosen |
| :---: | --- | --- |
| `0:00 – 0:30` | **Beranda (`/`)** | Tunjukkan hero value proposition, cara kerja 4 langkah, dan tampilan responsif (jika sempat, tunjukkan tampilan mobile via DevTools). |
| `0:30 – 1:00` | **Katalog (`/katalog`)** | Coba filter **Kategori** (8 kategori), **Provinsi** (38 provinsi), dan **Rentang Harga** (`≤ Rp50.000`, `Rp50rb–Rp100rb`), serta centang *"Hanya tampilkan mahasiswa terverifikasi"*. |
| `1:00 – 1:30` | **Detail Layanan & Profil Mahasiswa** | Klik 1 layanan → tunjukkan paket **harga tetap**, **durasi pengerjaan**, **batas revisi**, **lencana Terverifikasi**, serta klik profil mahasiswa untuk melihat portofolio tanpa ekspos NIM publik. |
| `1:30 – 2:15` | **Form Brief 12 Poin & Alur DP** | Klik tombol pesan (dengan akun UMKM) → tunjukkan **Formulir Brief Kerja Standar 12 poin** dan informasi **Pembayaran DP Bertahap (Verifikasi Manual Admin)** yang rapi tanpa teks simulasi mengganggu. |
| `2:15 – 2:45` | **Dashboard Mahasiswa / Admin** | Tunjukkan halaman manajemen paket (termasuk pratinjau otomatis komisi & pendapatan bersih) atau panel verifikasi KTM/DP di Dashboard Admin (`/admin`). |
| `2:45 – 3:00` | **Bukti Keamanan Privat (Opsional Bonus)** | Jelaskan bahwa tautan berkas KTM & bukti DP dilindungi server proxy `/api/files/[id]` (mengembalikan `HTTP 401` bila dibuka tanpa login). Tutup demo dan buka sesi tanya jawab. |

### Plan B Anti-Panik (Jika Wi-Fi Kampus Terputus / Lambat)
- Jangan panik atau menunggu loading lebih dari 10 detik.
- Langsung tethering hotspot ponsel cadangan, **atau** buka Slide 5 Pitch Deck dan folder lokal `docs/CP5/evidence/` yang sudah menyimpan 4 tangkapan layar asli produksi (`01_live_home_after_retest.png`, `02_live_service_detail_after_fix.png`, `03_live_order_and_dp_clean_ui.png`, `04_live_review_and_rating_5star.png`).

---

## 4. 10 Pertanyaan Antisipasi Dosen / Penguji & Kunci Jawaban

| No | Pertanyaan Kemungkinan dari Dosen | Penjawab Utama | Kunci Jawaban Berbasis Data |
| :---: | --- | :---: | --- |
| **1** | *Di CP 2 Asumsi A2 tentang kemauan bayar UMKM hanya 3 dari 5 yang langsung setuju. Bagaimana kalian memastikan UMKM benar-benar mau bayar?* | Rahmat Ubaidillah / Sabda | Kami mencatatnya sebagai Risiko `R-01` dan menindaklanjutinya lewat **`CRF-001`**: harga dikunci pada paket mikro ramah kantin (**Rp35.000–Rp150.000**) dengan **0% beban komisi bagi UMKM**, plus validasi ulang A2 dimasukkan langsung ke kuesioner UAT lapangan (pertanyaan nomor 12–14 pada Google Form UAT). |
| **2** | *Apa bedanya KampusKarya dengan Fiverr, Fastwork, Sribu, atau sekadar pesan lewat grup WhatsApp?* | Sabda Makkatutu | Dibanding platform global (Fiverr/Sribu), KampusKarya fokus pada **paket mikro terjangkau** dan **mahasiswa terverifikasi KTM** sehingga pemula tidak tenggelam oleh freelancer senior. Dibanding WhatsApp, KampusKarya memberi **brief standar 12 poin**, **batas revisi terkunci sistem**, **riwayat status**, dan **verifikasi DP oleh Admin**. |
| **3** | *Mengapa pembayaran DP masih verifikasi manual Admin, bukan langsung QRIS/Midtrans?* | Abd. Rahmad / Rahmat Nur | Sesuai strategi *Lean MVP* dan RAB akademik **Rp650.000**, verifikasi manual Admin menjaga biaya awal cloud & legalitas di **Rp0** tanpa memperlambat validasi pasar. Arsitektur pembayaran sudah terpisah rapi sehingga integrasi Midtrans QRIS (`0,7%`) dan VA (`Rp4.000`) siap masuk di **Q2 2027**, dan biaya transaksinya sudah dihitung dalam *Variable Cost* Analisis Kelayakan Bisnis. |
| **4** | *Bagaimana keamanan data mahasiswa (KTM) dan bukti bayar dari kebocoran?* | Rahmat Nur | Kami menerapkan kepatuhan draf **UU PDP No. 27/2022**: NIM tidak disimpan/ditampilkan di profil publik (`CRF-002`), identitas mahasiswa dikunci saat `pending/verified`, semua dokumen sensitif (KTM & bukti DP) disimpan di **Vercel Blob Privat** melalui proxy `/api/files/[id]` yang *fail-closed* (`HTTP 401` tanpa autentikasi), dan diamankan **827 baris Firestore Rules** yang lulus `17/17` uji upload & `12/12` uji hardening di Firebase Emulator. |
| **5** | *Apakah biaya operasional benar-benar Rp0? Bagaimana jika nanti penggunanya ramai?* | Abd. Rahmad | Rp0 berlaku pada fase MVP akademik & pilot awal (Vercel Hobby + Firebase Spark + Vercel Blob + GitHub). Pada **Dokumen 5 (Analisis Kelayakan Bisnis)**, kami sudah memproyeksikan biaya komersial penuh: Vercel Pro (~Rp320rb/bln), Firebase Blaze, domain `.id`, dan pemasaran total **Fixed Cost Rp750rb/bln** — dengan **BEP 100 trx/bln** dan **ROI +50%** pada skenario moderat Tahun 1. |
| **6** | *Bagaimana mencegah UMKM dan mahasiswa bertransaksi di luar platform (bypass) setelah kenal?* | Rahmat Ubaidillah | Pertama, **UMKM bebas biaya komisi (0%)**, sehingga tidak ada insentif harga bagi UMKM untuk keluar platform. Kedua, mahasiswa mendapat nilai tambah di dalam platform berupa **portofolio terverifikasi**, **perlindungan brief 12 poin + batas revisi** (agar tidak dikerjai revisi tanpa batas), dan **perlindungan DP awal** sebelum mulai bekerja. |
| **7** | *Mengapa aplikasi mendukung 38 provinsi padahal di dokumen PLAN-06 fokus di UIN Alauddin Makassar?* | Abd. Rahmad | Perubahan tersebut kami kendalikan secara formal lewat **`CRF-002`** (`CTRL-04` & `CTRL-05`). Arsitektur katalog dibuat siap nasional (38 provinsi & lintas kampus) agar tidak perlu bongkar ulang saat ekspansi, sementara lokasi **pilot dan UAT perdana tetap difokuskan di klaster UIN Alauddin Makassar Samata**, tanpa menambah biaya maupun durasi jadwal. |
| **8** | *Pengujian apa saja yang sudah dilakukan, dan apakah ada bug yang ditemukan lalu diperbaiki?* | Muh. Nur Fadillah | Kami menjalankan 4 lapis pengujian: `typecheck` + build 66 rute, **34/34 unit test**, **3 suite Firebase Emulator** (`17/17` upload, `12/12` rules, komisi), serta **3 pass Live E2E** siklus transaksi penuh di Vercel. Temuan UX nyata yang kami perbaiki adalah label *"simulasi pengujian"* pada alur pembayaran DP yang kami ganti di **24 file (commit `97eddbe`)** menjadi *"Pembayaran DP Bertahap (Verifikasi Manual Admin)"* dan telah lulus *retesting*. |
| **9** | *Apakah sudah dilakukan uji langsung ke pengguna asli (UAT)?* | Muh. Nur Fadillah / Sabda | *(Sampaikan jujur sesuai kondisi hari-H)*: Instrumen UAT 10 responden (5 UMKM + 5 Mahasiswa) beserta Google Form validasi A2 sudah kami siapkan dan publikasikan tanpa data fiktif. *(Jika pada 15 Jan 2027 data 10 responden sudah masuk, sebutkan langsung persentase keberhasilan mandiri, rata-rata skor Q1–Q5, dan hasil validasi harga A2 yang aktual!)* |
| **10** | *Apakah seluruh dokumen manajemen proyek MPSI (CP 1–5) sinkron dengan kode aplikasi?* | Abd. Rahmad | Ya, seluruh perubahan lingkup dari baseline `PLAN-06` sudah disinkronkan melalui `CRF-001` & `CRF-002`, lengkap dengan 11 dokumen kontrol & penutupan berbasis template resmi MPSI (`CTRL-01` s/d `CTRL-06`, `Pedoman Hasil Kerja`, dan `CLOS-01` s/d `CLOS-04`), Laporan Akhir Proyek, serta repositori GitHub dan Google Drive `CP 5` yang selaras. |

---

## 5. Checklist Kesiapan Hari-H (15 Januari 2027)

- [ ] Rekap jawaban Google Form UAT (5 UMKM + 5 Mahasiswa) & perbarui tabel hasil di Laporan Akhir + Slide 6 Pitch Deck.
- [ ] Pastikan minimal 1–2 layanan mahasiswa asli aktif & terverifikasi di `https://kampuskarya.vercel.app/katalog`.
- [ ] Cetak atau siapkan file final `CTRL-03`, `CTRL-06 MOM 3`, dan `CLOS-01` s/d `CLOS-04` untuk pengisian tanggal & tanda tangan pengesahan Pemilik Proyek (`Reza Maulana, S.Kom., M.T.`).
- [ ] Tes proyektor/HDMI, buka Pitch Deck + 2 tab live `kampuskarya.vercel.app`, dan lakukan 1 kali gladi bersih berdurasi ≤ 11 menit bersama seluruh 5 anggota tim.
