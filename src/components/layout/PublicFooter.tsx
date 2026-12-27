import Link from "next/link";
import { Briefcase } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-5">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-800 text-white">
                <Briefcase className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="text-base font-extrabold text-navy-900">KampusKarya</span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600">
              KampusKarya adalah marketplace jasa digital yang menghubungkan mahasiswa dari berbagai perguruan tinggi
              di Indonesia dengan pelaku UMKM di seluruh daerah melalui paket harga tetap, brief terstruktur, dan
              pemantauan kerja yang transparan.
            </p>
            <p className="mt-3 text-xs text-slate-500">
              Pembayaran DP bertahap diverifikasi secara manual oleh Admin sebelum pengerjaan dimulai.
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900">Platform</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/katalog" className="hover:text-navy-800">
                  Katalog Layanan
                </Link>
              </li>
              <li>
                <Link href="/cara-kerja" className="hover:text-navy-800">
                  Cara Kerja
                </Link>
              </li>
              <li>
                <Link href="/tentang" className="hover:text-navy-800">
                  Tentang KampusKarya
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-navy-800">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900">Kebijakan &amp; Bantuan</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/syarat-ketentuan" className="hover:text-navy-800">
                  Syarat &amp; Ketentuan
                </Link>
              </li>
              <li>
                <Link href="/privasi" className="hover:text-navy-800">
                  Kebijakan Privasi
                </Link>
              </li>
              <li>
                <Link href="/refund" className="hover:text-navy-800">
                  Kebijakan Refund
                </Link>
              </li>
              <li>
                <Link href="/kontak" className="hover:text-navy-800">
                  Kontak
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900">Mulai Sekarang</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/register?role=umkm" className="hover:text-navy-800">
                  Daftar sebagai UMKM
                </Link>
              </li>
              <li>
                <Link href="/register?role=student" className="hover:text-navy-800">
                  Daftar sebagai Mahasiswa
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-navy-800">
                  Masuk ke Akun
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} KampusKarya. Marketplace Jasa Digital Mahasiswa &amp; UMKM Indonesia.</p>
          <p>MVP Digital Service Marketplace</p>
        </div>
      </div>
    </footer>
  );
}
