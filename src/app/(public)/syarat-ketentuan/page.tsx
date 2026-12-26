import type { Metadata } from "next";
import Link from "next/link";
import { FileText, ShieldAlert } from "lucide-react";
import { TERMS_VERSION } from "@/lib/legal";
import { Card, CardContent } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan (Draf MVP)",
  description:
    "Draf Syarat dan Ketentuan penggunaan platform marketplace jasa digital KampusKarya bagi UMKM, Mahasiswa, dan pengunjung di Indonesia.",
};

export default function SyaratKetentuanPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-navy-200 bg-navy-50 px-3 py-1 text-xs font-semibold text-navy-800">
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          Draf Dokumen Kebijakan — Versi {TERMS_VERSION}
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Syarat &amp; Ketentuan Penggunaan</h1>
        <p className="text-sm text-slate-600">
          Versi: <strong>{TERMS_VERSION}</strong> &middot; Terakhir diperbarui: Desember 2026 &middot; Berlaku untuk
          penggunaan layanan MVP KampusKarya.
        </p>
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <p>
          <strong>Status Draf MVP:</strong> Dokumen ini merupakan draf ketentuan operasional untuk tahap uji coba
          (Minimum Viable Product) KampusKarya. Pembayaran DP pada versi ini adalah <strong>simulasi</strong> dan tidak
          memproses dana sungguhan. Sebelum peluncuran komersial dengan pembayaran nyata, dokumen ini akan ditinjau
          bersama penasihat hukum terkait.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-6 py-6 text-sm leading-relaxed text-slate-700">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">1. Ruang Lingkup Platform</h2>
            <p>
              KampusKarya adalah platform marketplace jasa digital yang menghubungkan <strong>Mahasiswa</strong> dari
              berbagai perguruan tinggi di Indonesia sebagai penyedia jasa kreatif/digital dengan pelaku{" "}
              <strong>UMKM</strong> di seluruh Indonesia sebagai pemesan jasa. KampusKarya menyediakan katalog paket
              harga tetap, formulir brief standar, pencatatan revisi terbatas, serta pemantauan progres pekerjaan.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">2. Akun, Verifikasi Email &amp; Identitas</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Pengguna dapat mendaftar sebagai <strong>UMKM</strong> atau <strong>Mahasiswa</strong> menggunakan akun
                Google (terverifikasi otomatis) atau Email &amp; Kata Sandi (wajib verifikasi email sebelum masuk
                dashboard).
              </li>
              <li>
                Mahasiswa wajib mengunggah Kartu Tanda Mahasiswa (KTM) atau bukti status mahasiswa aktif untuk ditinjau
                Admin sebelum dapat menerbitkan layanan di katalog publik.
              </li>
              <li>
                Setelah status mahasiswa sedang diverifikasi atau terverifikasi, nama lengkap dan asal perguruan tinggi
                dikunci untuk menjaga keaslian identitas di katalog.
              </li>
              <li>
                Pengguna bertanggung jawab penuh atas kerahasiaan akun serta kebenaran informasi yang dicantumkan.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">3. Pemesanan, Brief &amp; Batas Revisi</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Setiap pesanan wajib disertai formulir brief standar yang memuat deskripsi kebutuhan, ukuran/format
                hasil, teks wajib, konsep warna, dan tenggat waktu.
              </li>
              <li>
                Jumlah revisi mengikuti batas kuota pada paket layanan yang dipilih saat pemesanan (maksimal sesuai
                ketentuan paket — tidak tersedia revisi tanpa batas).
              </li>
              <li>
                Seluruh perubahan status pesanan, pengiriman hasil kerja, permintaan revisi, dan konfirmasi selesai
                dicatat secara otomatis oleh server sebagai jejak audit transaksi.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">4. Simulasi Pembayaran DP &amp; Komisi Transaksi</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Pada tahap MVP ini, seluruh unggahan bukti DP bersifat <strong>simulasi pengujian</strong> dan diverifikasi
                secara manual oleh Admin. KampusKarya belum memproses pembayaran uang asli maupun layanan escrow resmi.
              </li>
              <li>
                <strong>Harga UMKM tetap sesuai harga paket layanan</strong> tanpa tambahan biaya admin atau pajak dari
                platform.
              </li>
              <li>
                KampusKarya dapat menerapkan <strong>komisi transaksi berbasis keberhasilan (success-based fee)</strong>{" "}
                yang dipotong dari pendapatan mahasiswa <em>hanya apabila pesanan berstatus Selesai</em>. Rincian
                perkiraan komisi dan pendapatan bersih ditampilkan transparan kepada mahasiswa sebelum layanan
                diterbitkan dan pada setiap detail pesanan.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">5. Hak Kekayaan Intelektual &amp; Konten Terlarang</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Mahasiswa menjamin hasil pekerjaan yang diserahkan merupakan karya orisinal atau menggunakan aset
                berlisensi sah, serta tidak melanggar hak cipta pihak ketiga.
              </li>
              <li>
                Pengguna dilarang mengunggah konten berbahaya, menyesatkan, melanggar hukum, file skrip/eksekusi
                berbahaya, atau menyalahgunakan data pengguna lain.
              </li>
              <li>
                Admin berhak menangguhkan layanan, menyembunyikan ulasan yang melanggar, atau menonaktifkan akun yang
                terbukti menyalahgunakan platform.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">6. Perubahan Ketentuan &amp; Kontak</h2>
            <p>
              Ketentuan ini dapat diperbarui sewaktu-waktu seiring pengembangan KampusKarya. Baca juga{" "}
              <Link href="/privasi" className="font-semibold text-navy-800 hover:underline">
                Kebijakan Privasi
              </Link>{" "}
              dan{" "}
              <Link href="/refund" className="font-semibold text-navy-800 hover:underline">
                Kebijakan Pembatalan &amp; Refund
              </Link>
              , atau hubungi kami melalui halaman{" "}
              <Link href="/kontak" className="font-semibold text-navy-800 hover:underline">
                Kontak
              </Link>
              .
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
