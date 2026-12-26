import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle, Clock, HelpCircle, Mail, MapPin, ShieldCheck } from "lucide-react";
import { LEGAL_CONTACT_EMAIL, LEGAL_CONTACT_IS_PLACEHOLDER } from "@/lib/legal";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Kontak & Bantuan",
  description:
    "Hubungi tim pengelola KampusKarya untuk bantuan verifikasi mahasiswa, kendala akun, laporan pesanan, permintaan data pribadi, atau kerja sama.",
};

export default function KontakPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-navy-200 bg-navy-50 px-3 py-1 text-xs font-semibold text-navy-800">
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          Pusat Bantuan KampusKarya
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Kontak &amp; Bantuan</h1>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
          Butuh bantuan terkait verifikasi akun, koreksi identitas mahasiswa terverifikasi, kendala pesanan, permintaan
          hak data pribadi, atau kerja sama kampus dan komunitas UMKM? Hubungi pengelola KampusKarya melalui kanal resmi
          di bawah ini.
        </p>
      </div>

      {LEGAL_CONTACT_IS_PLACEHOLDER && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p>
            <strong>Catatan Pengelola:</strong> Alamat email dukungan masih berupa placeholder. Ubah konstanta{" "}
            <code className="rounded bg-white px-1 py-0.5 font-mono">LEGAL_CONTACT_EMAIL</code> di{" "}
            <code className="rounded bg-white px-1 py-0.5 font-mono">src/lib/legal.ts</code> dengan alamat email aktif
            Anda sebelum rilis publik.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-navy-800" aria-hidden="true" />
              Email Dukungan &amp; Privasi Resmi
            </CardTitle>
            <CardDescription>
              Untuk pertanyaan umum, verifikasi akun, laporan pesanan, serta permintaan hak subjek data pribadi.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-slate-700">
            <p>
              {LEGAL_CONTACT_IS_PLACEHOLDER ? (
                <span className="inline-block rounded-md border border-amber-300 bg-amber-50 px-2.5 py-1 font-mono text-xs font-bold text-amber-900">
                  {LEGAL_CONTACT_EMAIL}
                </span>
              ) : (
                <a
                  href={`mailto:${LEGAL_CONTACT_EMAIL}`}
                  className="font-semibold text-navy-800 hover:underline"
                >
                  {LEGAL_CONTACT_EMAIL}
                </a>
              )}
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <Clock className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <span>Layanan tinjauan Admin: Senin – Sabtu, 09.00 – 17.00 WITA</span>
            </div>
            <div className="flex items-start gap-2 text-xs text-slate-600">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
              <span>
                Berbasis di Makassar, melayani Mahasiswa &amp; UMKM seluruh Indonesia (
                <span className="font-medium text-amber-900">[ISI ALAMAT PENGELOLA / SEKRETARIAT RESMI]</span>)
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-navy-800" aria-hidden="true" />
              Format Laporan Cepat
            </CardTitle>
            <CardDescription>Sertakan detail berikut agar tim kami bisa menangani lebih cepat.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 pl-5 text-sm text-slate-700">
              <li>Email akun KampusKarya yang terdaftar (UMKM atau Mahasiswa).</li>
              <li>Kode pesanan terkait (jika menyangkut pesanan/revisi/pembatalan).</li>
              <li>Kronologi singkat kendala, permintaan koreksi identitas terverifikasi, atau penghapusan data.</li>
              <li>
                <strong>Jangan pernah</strong> mengirim kata sandi akun Anda melalui email atau pesan apa pun.
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardContent className="flex flex-col items-start justify-between gap-4 py-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-navy-800" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">Cari Jawaban Instan?</h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Pelajari alur pemesanan, verifikasi KTM, komisi transaksi, dan kebijakan refund di halaman panduan kami.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/faq" className={buttonClasses({ variant: "secondary", size: "sm" })}>
              Buka FAQ
            </Link>
            <Link href="/cara-kerja" className={buttonClasses({ size: "sm" })}>
              Cara Kerja
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
