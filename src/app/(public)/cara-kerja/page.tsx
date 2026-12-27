import type { Metadata } from "next";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { SimulationNotice } from "@/components/ui/Notices";

export const metadata: Metadata = {
  title: "Cara Kerja",
  description:
    "Panduan lengkap alur pemesanan layanan digital di KampusKarya dari pengisian brief standar, pembayaran DP bertahap, revisi terbatas, hingga ulasan.",
};

const umkmSteps = [
  { n: "1", title: "Daftar & Lengkapi Profil Usaha", desc: "Buat akun UMKM dan isi informasi dasar usaha Anda." },
  { n: "2", title: "Pilih Layanan & Paket Harga Tetap", desc: "Bandingkan portofolio mahasiswa terverifikasi, estimasi hari, dan batas revisi paket." },
  { n: "3", title: "Isi Formulir Brief Standar", desc: "Masukkan tujuan, teks wajib, warna/konsep, ukuran hasil, referensi gambar, dan tenggat." },
  { n: "4", title: "Unggah Bukti Pembayaran DP", desc: "Setelah mahasiswa menerima pesanan, unggah bukti transfer DP untuk diverifikasi manual oleh Admin." },
  { n: "5", title: "Tinjau Hasil, Revisi & Beri Ulasan", desc: "Tinjau hasil pekerjaan, ajukan revisi dalam batas paket bila perlu, konfirmasi selesai, lalu beri rating." },
];

const studentSteps = [
  { n: "1", title: "Daftar & Ajukan Verifikasi Mahasiswa", desc: "Lengkapi data kampus/prodi dan unggah KTM agar mendapatkan lencana Terverifikasi dari Admin." },
  { n: "2", title: "Unggah Portofolio & Buat Paket Layanan", desc: "Susun 1–3 paket harga tetap dengan durasi, persentase DP awal, dan batas revisi pasti." },
  { n: "3", title: "Tinjau Brief & Konfirmasi Pesanan", desc: "Periksa brief pesanan masuk sebelum menerima atau menolak pesanan." },
  { n: "4", title: "Kerjakan & Unggah Hasil Pekerjaan", desc: "Mulai pengerjaan setelah Admin menyetujui bukti pembayaran DP, lalu unggah hasil secara berversi." },
  {
    n: "5",
    title: "Selesaikan Revisi, Terima Pendapatan Bersih & Bangun Reputasi",
    desc: "Tindak lanjuti catatan revisi (sesuai kuota paket) dan kumpulkan ulasan asli. Komisi transaksi hanya dipotong dari pendapatan mahasiswa apabila pesanan selesai.",
  },
];

export default function CaraKerjaPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-navy-800">Panduan Alur Kerja</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Cara Kerja KampusKarya
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
          Setiap pesanan mengikuti alur status terstruktur dari pengajuan brief hingga penyelesaian dan ulasan agar
          kedua pihak memiliki kepastian yang sama.
        </p>
      </div>

      <SimulationNotice />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Alur untuk Pelaku UMKM</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {umkmSteps.map((s) => (
              <div key={s.n} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-white">
                  {s.n}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              </div>
            ))}
            <div className="pt-2">
              <Link href="/register?role=umkm" className={buttonClasses({ className: "w-full" })}>
                Daftar sebagai UMKM
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Alur untuk Mahasiswa Penyedia Jasa</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {studentSteps.map((s) => (
              <div key={s.n} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-white">
                  {s.n}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{s.title}</h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              </div>
            ))}
            <div className="pt-2">
              <Link href="/register?role=student" className={buttonClasses({ variant: "secondary", className: "w-full" })}>
                Daftar sebagai Mahasiswa
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-navy-200 bg-navy-50/40">
        <CardHeader>
          <CardTitle>Transparansi Komisi Transaksi (Khusus Mahasiswa)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm leading-relaxed text-slate-700">
          <p>
            KampusKarya menerapkan skema <strong>komisi berbasis keberhasilan (success-based fee)</strong> untuk
            mendukung operasional platform secara berkelanjutan — <strong>tanpa pajak tambahan dan tanpa biaya admin</strong>.
          </p>
          <ul className="list-disc space-y-1 pl-5 text-xs sm:text-sm">
            <li>
              <strong>UMKM membayar sesuai harga paket layanan</strong> tanpa tambahan biaya apa pun.
            </li>
            <li>
              <strong>Komisi hanya dipotong dari pendapatan mahasiswa apabila pesanan selesai</strong> dan dikonfirmasi.
              Pendapatan bersih mahasiswa = harga layanan dikurangi komisi transaksi.
            </li>
            <li>
              <strong>Pesanan dibatalkan atau ditolak tidak dikenakan komisi (Rp0)</strong>. Selama proses revisi,
              status komisi tetap estimasi.
            </li>
            <li>
              Mahasiswa dapat melihat perkiraan komisi dan pendapatan bersih secara transparan saat membuat paket layanan
              maupun pada halaman dashboard dan detail pesanan.
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
