import type { Metadata } from "next";
import Link from "next/link";
import { Lock, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Kebijakan Privasi (Draf MVP)",
  description:
    "Draf Kebijakan Privasi KampusKarya mengenai pengumpulan data akun, perlindungan dokumen KTM & bukti DP privat, serta hak privasi pengguna.",
};

export default function PrivasiPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-navy-200 bg-navy-50 px-3 py-1 text-xs font-semibold text-navy-800">
          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
          Draf Dokumen Kebijakan — Versi MVP
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Kebijakan Privasi</h1>
        <p className="text-sm text-slate-600">
          Terakhir diperbarui: Desember 2026 &middot; Komitmen perlindungan data Mahasiswa dan UMKM di KampusKarya.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-6 py-6 text-sm leading-relaxed text-slate-700">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">1. Data yang Kami Kumpulkan</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong>Data Akun:</strong> alamat email, nama tampilan, peran akun (UMKM/Mahasiswa), dan status
                verifikasi email melalui Firebase Authentication.
              </li>
              <li>
                <strong>Profil Publik Mahasiswa:</strong> nama lengkap, asal perguruan tinggi, fakultas, program studi,
                kota/provinsi, bio, keahlian, foto profil, layanan, dan portofolio yang dipublikasikan. KampusKarya
                tidak mempublikasikan NIM, email pribadi, ataupun foto KTM pada halaman publik.
              </li>
              <li>
                <strong>Profil UMKM:</strong> nama usaha, nama pemilik, kategori usaha, lokasi usaha, deskripsi usaha,
                serta alamat/kontak usaha yang disimpan secara privat (hanya dapat diakses pemilik dan Admin).
              </li>
              <li>
                <strong>Data Transaksi &amp; Dokumen Pesanan:</strong> formulir brief, lampiran referensi, bukti
                pembayaran DP simulasi, hasil pekerjaan, permintaan revisi, ulasan, dan riwayat status.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">2. Pemisahan Penyimpanan Publik &amp; Privat</h2>
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-950">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <p>
                Dokumen sensitif — termasuk <strong>foto KTM/bukti mahasiswa</strong>,{" "}
                <strong>bukti pembayaran DP simulasi</strong>, <strong>lampiran brief</strong>,{" "}
                <strong>hasil pekerjaan</strong>, dan <strong>lampiran revisi</strong> — disimpan pada penyimpanan
                privat terpisah tanpa URL publik permanen. Setiap pengunduhan memverifikasi token sesi, peran, dan
                kepemilikan pesanan di server.
              </p>
            </div>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">3. Tujuan Penggunaan Data</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Mengautentikasi akun, memverifikasi alamat email, serta mencegah penyalahgunaan akses lintas peran.</li>
              <li>Memverifikasi status mahasiswa aktif oleh Admin sebelum layanan ditampilkan di katalog publik.</li>
              <li>Memfasilitasi alur pemesanan, pengiriman hasil kerja, revisi, ulasan, dan pelaporan komisi.</li>
              <li>Mencatat jejak audit administratif untuk penanganan sengketa atau keamanan sistem.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">4. Pembagian Data kepada Pihak Ketiga</h2>
            <p>
              KampusKarya tidak menjual data pribadi pengguna. Infrastruktur penyimpanan dan autentikasi menggunakan
              layanan cloud terpercaya (Google Firebase dan Vercel) sesuai kebutuhan teknis pengoperasian aplikasi.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">5. Hak Pengguna &amp; Penghapusan Data</h2>
            <p>
              Anda berhak memperbarui data profil, meminta koreksi data identitas terverifikasi (melalui verifikasi
              Admin), atau mengajukan permohonan penghapusan akun &amp; dokumen pribadi dengan menghubungi tim kami di{" "}
              <Link href="/kontak" className="font-semibold text-navy-800 hover:underline">
                halaman Kontak
              </Link>
              .
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
