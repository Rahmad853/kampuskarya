import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Lock, ShieldCheck } from "lucide-react";
import { LEGAL_CONTACT_EMAIL, LEGAL_CONTACT_IS_PLACEHOLDER, PRIVACY_VERSION } from "@/lib/legal";
import { Card, CardContent } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Kebijakan Privasi (Draf UU PDP — MVP)",
  description:
    "Draf Kebijakan Privasi KampusKarya yang diselaraskan dengan UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP) untuk versi MVP.",
};

function PlaceholderTag({ text }: { text: string }) {
  return (
    <span className="inline-block rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 font-mono text-xs font-semibold text-amber-900">
      {text}
    </span>
  );
}

export default function PrivasiPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-navy-200 bg-navy-50 px-3 py-1 text-xs font-semibold text-navy-800">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Draf Kebijakan Privasi — Selaras UU PDP (Versi {PRIVACY_VERSION})
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Kebijakan Privasi</h1>
        <p className="text-sm text-slate-600">
          Versi: <strong>{PRIVACY_VERSION}</strong> &middot; Terakhir diperbarui: Desember 2026 &middot; Mengacu pada
          prinsip Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP).
        </p>
      </div>

      {/* Daftar bagian wajib diisi pengelola */}
      <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <div className="space-y-1.5">
          <p className="font-bold">Bagian yang Wajib Diisi Pengelola Sebelum Rilis Publik:</p>
          <p>
            Dokumen ini merupakan <strong>draf kebijakan versi MVP</strong> yang disusun sesuai perilaku teknis
            aplikasi saat ini. Seluruh bagian bertanda kuning seperti{" "}
            <PlaceholderTag text="[ISI OLEH PENGELOLA: ...]" /> wajib dilengkapi dengan identitas resmi pengelola dan
            ditinjau sebelum pembukaan layanan komersial penuh.
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="space-y-7 py-6 text-sm leading-relaxed text-slate-700">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">1. Identitas Pengendali Data Pribadi</h2>
            <p>
              Pengendali Data Pribadi atas layanan digital KampusKarya adalah:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Nama Pengelola / Badan Hukum:</strong>{" "}
                <PlaceholderTag text="[ISI OLEH PENGELOLA: Nama Perorangan/Tim/PT/CV Pengelola KampusKarya]" />
              </li>
              <li>
                <strong>Alamat Domisili / Kantor Resmi:</strong>{" "}
                <PlaceholderTag text="[ISI OLEH PENGELOLA: Alamat Lengkap & Kota]" />
              </li>
              <li>
                <strong>Email Kontak &amp; Penanggung Jawab Pelindungan Data (PIC/DPO):</strong>{" "}
                {LEGAL_CONTACT_IS_PLACEHOLDER ? (
                  <PlaceholderTag text={LEGAL_CONTACT_EMAIL} />
                ) : (
                  <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="font-semibold text-navy-800 hover:underline">
                    {LEGAL_CONTACT_EMAIL}
                  </a>
                )}
              </li>
              <li>
                <strong>Nomor Kontak Resmi (Opsional):</strong>{" "}
                <PlaceholderTag text="[ISI OLEH PENGELOLA: Nomor Telepon/WhatsApp Resmi]" />
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">2. Data Pribadi yang Kami Kumpulkan</h2>
            <p>
              Kami hanya mengumpulkan data yang secara nyata diproses oleh fitur aplikasi KampusKarya saat ini:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Data Akun &amp; Autentikasi:</strong> alamat email, nama tampilan, peran akun (UMKM atau
                Mahasiswa), status verifikasi email, foto profil Google (bila mendaftar dengan Google), serta waktu dan
                versi persetujuan Syarat &amp; Ketentuan dan Kebijakan Privasi (<code>termsAcceptedAt</code>,{" "}
                <code>termsVersion</code>, <code>privacyVersion</code>).
              </li>
              <li>
                <strong>Data Profil Publik Mahasiswa:</strong> nama lengkap, asal perguruan tinggi, fakultas, program
                studi, semester (opsional), kota/provinsi, bio, keahlian, foto profil, layanan, dan portofolio yang
                dipublikasikan. KampusKarya <strong>tidak</strong> mengumpulkan ataupun menampilkan Nomor Induk
                Mahasiswa (NIM) pada profil publik, dan tidak mempublikasikan email maupun foto KTM di halaman publik.
              </li>
              <li>
                <strong>Dokumen Verifikasi Identitas Mahasiswa (Privat):</strong> foto/PDF Kartu Tanda Mahasiswa (KTM)
                atau bukti status mahasiswa aktif yang diunggah khusus untuk ditinjau Admin sebelum layanan dapat
                diterbitkan.
              </li>
              <li>
                <strong>Data Usaha UMKM (Privat untuk Pemilik &amp; Admin):</strong> nama usaha, nama
                pemilik/penanggung jawab, kategori usaha, deskripsi usaha, kota/provinsi, alamat, nomor telepon, dan
                logo usaha (logo bersifat publik bila diunggah).
              </li>
              <li>
                <strong>Data Transaksi &amp; Pesanan:</strong> formulir brief pekerjaan, tautan/lampiran referensi,
                bukti pembayaran DP <strong>simulasi</strong>, file hasil pekerjaan, catatan &amp; lampiran revisi,
                ulasan dan rating, catatan komisi transaksi mahasiswa, notifikasi, serta riwayat status pesanan.
              </li>
              <li>
                <strong>Data Teknis Terbatas:</strong> alamat IP permintaan pada endpoint API untuk pembatasan laju
                permintaan (<em>rate limiting</em>) dan catatan audit akses Admin terhadap dokumen privat.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">3. Dasar Pemrosesan &amp; Tujuan (Pasal 20–22 UU PDP)</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Persetujuan Eksplisit Subjek Data:</strong> diberikan melalui kotak centang persetujuan saat
                pendaftaran akun Email &amp; Kata Sandi maupun penyelesaian profil Google, termasuk untuk verifikasi
                identitas KTM mahasiswa.
              </li>
              <li>
                <strong>Pelaksanaan Perjanjian / Layanan:</strong> memproses pembuatan pesanan, pengiriman brief,
                verifikasi bukti DP simulasi, pengiriman hasil pekerjaan, revisi terbatas, penyelesaian pesanan, ulasan,
                dan perhitungan komisi transaksi.
              </li>
              <li>
                <strong>Kepentingan Keamanan &amp; Audit Platform:</strong> mencegah akses tidak sah antar-pengguna,
                menegakkan verifikasi email, mengunci nama lengkap dan asal perguruan tinggi mahasiswa saat sedang/sudah
                diverifikasi KTM, serta mencatat jejak audit administratif.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              4. Pemisahan Penyimpanan Publik &amp; Privat serta Keamanan Teknis
            </h2>
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-950">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <p>
                <strong>Pemisahan Akses Nyata di Sistem:</strong> Foto profil, logo usaha, thumbnail layanan, dan gambar
                portofolio disimpan di penyimpanan publik untuk ditampilkan di katalog. Dokumen sensitif — yaitu{" "}
                <strong>foto/PDF KTM</strong>, <strong>bukti pembayaran DP simulasi</strong>,{" "}
                <strong>lampiran brief</strong>, <strong>hasil pekerjaan</strong>, dan <strong>lampiran revisi</strong>{" "}
                — disimpan pada penyimpanan privat terpisah tanpa URL publik permanen. Setiap permintaan unggah dan
                unduh memeriksa token autentikasi Firebase, status verifikasi email, peran akun, dan kepemilikan pesanan
                di server.
              </p>
            </div>
            <p className="text-xs text-slate-600">
              Catatan transparansi MVP: Pembayaran DP pada versi ini adalah <strong>simulasi</strong> — mohon tidak
              mengunggah data kartu kredit, PIN, OTP, atau dokumen perbankan sensitif pada kolom bukti simulasi.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              5. Pihak Ketiga &amp; Transfer Data Lintas Negara (Pasal 56 UU PDP)
            </h2>
            <p>
              KampusKarya tidak menjual data pribadi pengguna. Untuk mengoperasikan aplikasi, data diproses melalui
              penyedia infrastruktur cloud pihak ketiga berikut yang dapat memiliki pusat data di luar wilayah hukum
              Republik Indonesia:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Google Firebase (Authentication &amp; Cloud Firestore):</strong> autentikasi akun (termasuk
                Google Sign-In &amp; pengiriman email verifikasi/reset sandi) serta penyimpanan basis data aplikasi.
              </li>
              <li>
                <strong>Vercel &amp; Vercel Blob (Region Singapura / <code>sin1</code> &amp; jaringan global):</strong>{" "}
                hosting aplikasi web, endpoint API server, penyimpanan file publik, serta penyimpanan file privat
                terpisah.
              </li>
            </ul>
            <p>
              Dengan menyetujui Kebijakan Privasi ini saat mendaftar, Anda memahami dan menyetujui pemrosesan serta
              transfer data ke infrastruktur penyedia layanan tersebut sesuai ketentuan Pasal 56 UU PDP.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">6. Jangka Waktu Penyimpanan / Retensi Data (Pasal 21 UU PDP)</h2>
            <p>
              Transparansi kondisi teknis versi MVP saat ini:
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Sistem MVP <strong>belum</strong> memiliki mekanisme penghapusan otomatis terjadwal (*automated purge*).
                Data profil, dokumen KTM, riwayat pesanan, dan log transaksi disimpan selama akun aktif atau hingga
                permintaan penghapusan diproses secara manual oleh Pengelola.
              </li>
              <li>
                Kebijakan masa retensi standar yang ditetapkan Pengelola:{" "}
                <PlaceholderTag text="[ISI OLEH PENGELOLA: mis. Data akun & KTM dihapus maksimal 30 hari setelah permintaan hapus akun; data ringkasan transaksi disimpan X tahun untuk audit]" />
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">7. Hak Subjek Data Pribadi (Pasal 5–13 UU PDP)</h2>
            <p>Sesuai UU PDP, Anda berhak untuk:</p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Mengakses dan memperbarui data profil:</strong> sebagian besar data profil usaha UMKM dan data
                keahlian/bio Mahasiswa dapat diubah langsung melalui dashboard. Khusus koreksi{" "}
                <strong>nama lengkap</strong> atau <strong>asal perguruan tinggi</strong> bagi Mahasiswa yang sedang
                atau sudah terverifikasi KTM, permintaan dilakukan melalui Admin dengan bukti sah.
              </li>
              <li>
                <strong>Meminta penghapusan akun/data, penarikan persetujuan, atau salinan data:</strong> saat ini
                aplikasi <strong>belum menyediakan tombol hapus akun mandiri maupun ekspor data pribadi otomatis</strong>{" "}
                di dashboard. Permintaan tersebut dapat diajukan secara tertulis ke{" "}
                {LEGAL_CONTACT_IS_PLACEHOLDER ? (
                  <PlaceholderTag text={LEGAL_CONTACT_EMAIL} />
                ) : (
                  <a href={`mailto:${LEGAL_CONTACT_EMAIL}`} className="font-semibold text-navy-800 hover:underline">
                    {LEGAL_CONTACT_EMAIL}
                  </a>
                )}{" "}
                menggunakan alamat email akun terdaftar untuk diproses secara manual oleh Pengelola dalam target waktu{" "}
                <PlaceholderTag text="[ISI OLEH PENGELOLA: mis. paling lambat 3×24 jam / 7 hari kerja]" />.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">
              8. Penanganan Insiden &amp; Kegagalan Pelindungan Data (Pasal 46 UU PDP)
            </h2>
            <p>
              Apabila terjadi kegagalan pelindungan data pribadi yang berdampak pada akun atau dokumen Anda, Pengelola
              berkomitmen menyampaikan pemberitahuan tertulis paling lambat <strong>3×24 jam</strong> sejak insiden
              diketahui kepada pengguna terdampak dan lembaga berwenang sesuai ketentuan Pasal 46 UU PDP, mencakup data
              yang terdampak, waktu kejadian, serta langkah penanganan yang dilakukan.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">9. Pembaruan Kebijakan &amp; Kontak</h2>
            <p>
              Kebijakan Privasi ini dapat diperbarui seiring pengembangan fitur dan ketentuan hukum. Setiap pembaruan
              akan disertai nomor versi dan tanggal pembaruan terbaru. Pertanyaan atau pengaduan terkait data pribadi
              dapat disampaikan melalui halaman{" "}
              <Link href="/kontak" className="font-semibold text-navy-800 hover:underline">
                Kontak &amp; Bantuan
              </Link>
              .
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
