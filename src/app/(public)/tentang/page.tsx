import type { Metadata } from "next";
import Link from "next/link";
import { Building2, CheckCircle2, GraduationCap, ShieldCheck } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Tentang KampusKarya",
  description:
    "Pelajari misi KampusKarya menghubungkan mahasiswa lintas perguruan tinggi di seluruh Indonesia dengan pelaku UMKM melalui layanan digital terjangkau.",
};

export default function TentangPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wider text-navy-800">Tentang KampusKarya</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Kolaborasi Mahasiswa dan UMKM Indonesia dalam Satu Platform Digital
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600">
          KampusKarya adalah platform marketplace jasa digital berskala nasional yang menghubungkan{" "}
          <strong>mahasiswa dari berbagai perguruan tinggi di seluruh Indonesia</strong> dengan{" "}
          <strong>pelaku UMKM dari berbagai kota dan provinsi</strong>. Kami menjembatani kebutuhan UMKM akan layanan
          kreatif dan digital yang terjangkau dengan peluang proyek nyata bagi mahasiswa untuk membangun portofolio
          profesional.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <Card>
          <CardContent className="p-6">
            <Building2 className="h-7 w-7 text-navy-800" />
            <h2 className="mt-4 text-base font-bold text-slate-900">Untuk Pelaku UMKM</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Akses mudah ke layanan poster, menu, spanduk, logo, konten media sosial, dan katalog digital dengan harga
              tetap yang transparan.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <GraduationCap className="h-7 w-7 text-navy-800" />
            <h2 className="mt-4 text-base font-bold text-slate-900">Untuk Mahasiswa</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Ruang profesional untuk memamerkan portofolio, melatih komunikasi klien melalui brief terstruktur,
              membangun reputasi, dan memperoleh penghasilan.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <ShieldCheck className="h-7 w-7 text-navy-800" />
            <h2 className="mt-4 text-base font-bold text-slate-900">Transparansi &amp; Kepercayaan</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Profil mahasiswa diverifikasi oleh Admin, ulasan berasal murni dari pesanan selesai, dan setiap perubahan
              status pesanan tercatat dengan rapi.
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900">Prinsip Versi MVP KampusKarya</h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-700">
            {[
              "Paket harga tetap yang jelas sejak awal (contoh rentang awal Rp35.000–Rp150.000).",
              "Formulir brief kerja standar 12 poin untuk meminimalkan kesalahpahaman antara UMKM dan mahasiswa.",
              "Batas revisi terukur sesuai paket layanan — tidak ada revisi tanpa batas yang merugikan kedua pihak.",
              "Alur pembayaran DP pada versi MVP bersifat SIMULASI (tidak memproses uang sungguhan dan bukan escrow sungguhan) untuk keperluan pengujian alur kerja.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/katalog" className={buttonClasses()}>
              Jelajahi Katalog Layanan
            </Link>
            <Link href="/cara-kerja" className={buttonClasses({ variant: "secondary" })}>
              Pelajari Cara Kerja
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
