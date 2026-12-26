import type { Metadata } from "next";
import Link from "next/link";
import { RotateCcw, ShieldAlert } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Kebijakan Pembatalan & Refund (Draf MVP)",
  description:
    "Draf Kebijakan Pembatalan pesanan, penolakan bukti DP simulasi, serta pencatatan koreksi refund di KampusKarya.",
};

export default function RefundPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-navy-200 bg-navy-50 px-3 py-1 text-xs font-semibold text-navy-800">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Draf Dokumen Kebijakan — Versi MVP
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Kebijakan Pembatalan &amp; Refund</h1>
        <p className="text-sm text-slate-600">
          Terakhir diperbarui: Desember 2026 &middot; Transparansi pembatalan, revisi, dan koreksi refund di
          KampusKarya.
        </p>
      </div>

      <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
        <p>
          <strong>Catatan Penting MVP:</strong> Saat ini pembayaran DP di KampusKarya masih berupa{" "}
          <strong>simulasi pengujian MVP</strong> — tidak ada dana sungguhan yang dipotong atau ditampung oleh sistem.
          Aturan di bawah menjelaskan alur pembatalan dan pencatatan koreksi transaksi yang berlaku pada platform ini.
        </p>
      </div>

      <Card>
        <CardContent className="space-y-6 py-6 text-sm leading-relaxed text-slate-700">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">1. Pembatalan oleh UMKM</h2>
            <p>
              UMKM dapat membatalkan pesanan secara langsung selama pesanan masih berstatus{" "}
              <strong>Menunggu Konfirmasi</strong>, <strong>Diterima</strong>, atau <strong>Menunggu Bukti DP</strong>{" "}
              (sebelum bukti pembayaran simulasi dikirim untuk diverifikasi Admin). Alasan pembatalan wajib dicantumkan
              dan tercatat dalam riwayat pesanan.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">2. Penolakan oleh Mahasiswa &amp; Bukti DP Ditolak</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Mahasiswa dapat menolak pesanan baru pada status <strong>Menunggu Konfirmasi</strong> apabila brief
                berada di luar cakupan keahlian atau jadwal tidak memungkinkan, dengan menyertakan alasan yang jelas.
              </li>
              <li>
                Apabila bukti pembayaran DP simulasi ditolak Admin karena ketidaksesuaian data, status pesanan kembali ke{" "}
                <strong>Menunggu Bukti DP</strong> agar UMKM dapat mengunggah ulang atau membatalkan pesanan.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">3. Penyelesaian Kendala &amp; Revisi</h2>
            <p>
              Ketika hasil pekerjaan dikirim (<em>Menunggu Review UMKM</em>), UMKM dapat menggunakan kuota revisi sesuai
              paket yang dipilih untuk meminta perbaikan terstruktur sebelum mengonfirmasi pesanan selesai. Jika terjadi
              sengketa atau pekerjaan tidak dapat dilanjutkan pada tahap pengerjaan, Admin dapat meninjau bukti brief
              dan hasil kerja untuk mengambil keputusan pembatalan administratif.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">4. Dampak terhadap Komisi Transaksi &amp; Koreksi Refund</h2>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                Pesanan yang <strong>Dibatalkan</strong> atau <strong>Ditolak</strong> sebelum selesai otomatis mengubah
                status komisi menjadi <strong>Batal (Rp0)</strong> — tidak ada komisi yang dikenakan kepada mahasiswa.
              </li>
              <li>
                Apabila terjadi refund setelah pesanan berstatus <strong>Selesai</strong>, Admin mencatat{" "}
                <strong>entri koreksi refund</strong> terpisah tanpa menghapus riwayat transaksi asli sehingga catatan
                keuangan tetap transparan dan dapat diaudit oleh mahasiswa maupun Admin.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">5. Pengajuan Bantuan Pembatalan / Sengketa</h2>
            <p>
              Untuk melaporkan kendala pesanan atau mengajukan peninjauan refund, sertakan kode pesanan (contoh:{" "}
              <code>KK-2026XX-XXXXX</code>) dan hubungi tim KampusKarya melalui{" "}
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
