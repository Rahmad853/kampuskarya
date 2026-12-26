"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonClasses } from "@/components/ui/Button";

const faqs = [
  {
    q: "Apakah pembayaran di KampusKarya menggunakan uang sungguhan?",
    a: "Tidak. Pada versi MVP ini, seluruh mekanisme pembayaran DP bersifat SIMULASI untuk menguji alur pemesanan dan verifikasi Admin. Aplikasi tidak terhubung ke payment gateway dan tidak memproses dana sungguhan maupun layanan escrow sungguhan.",
  },
  {
    q: "Bagaimana cara memastikan mahasiswa penyedia jasa dapat dipercaya?",
    a: "Mahasiswa dapat mengajukan verifikasi identitas mahasiswa (data kampus/prodi dan foto KTM privat) yang diperiksa langsung oleh Admin. Mahasiswa yang lolos akan mendapatkan lencana Terverifikasi dan dapat menerbitkan paket layanan di katalog.",
  },
  {
    q: "Mengapa batas revisi tidak bisa tanpa batas?",
    a: "Untuk menjaga keadilan waktu pengerjaan bagi mahasiswa sekaligus kejelasan ekspektasi bagi UMKM, setiap paket layanan memiliki batas revisi pasti (misalnya 1 hingga 3 kali) yang tercatat otomatis oleh sistem.",
  },
  {
    q: "Bagaimana jika layanan belum memiliki rating atau ulasan?",
    a: "KampusKarya tidak menampilkan rating palsu. Layanan yang belum memiliki pesanan selesai dan diulas akan menampilkan status 'Belum memiliki ulasan'.",
  },
  {
    q: "Apakah mahasiswa dari semua perguruan tinggi dan UMKM dari seluruh Indonesia boleh bergabung?",
    a: "Ya. KampusKarya terbuka untuk mahasiswa aktif dari berbagai perguruan tinggi negeri maupun swasta di seluruh Indonesia serta pelaku UMKM dari seluruh kota, kabupaten, dan provinsi di Indonesia.",
  },
  {
    q: "Bagaimana skema komisi transaksi bagi mahasiswa di KampusKarya?",
    a: "KampusKarya menggunakan komisi berbasis keberhasilan (success-based fee) tanpa pajak tambahan dan tanpa biaya admin. UMKM selalu membayar sesuai harga layanan. Komisi hanya dipotong dari pendapatan mahasiswa ketika pesanan selesai dan dikonfirmasi (pendapatan bersih = harga layanan dikurangi komisi). Jika pesanan dibatalkan atau ditolak, komisi bernilai Rp0. Mahasiswa dapat melihat perkiraan komisi dan pendapatan bersih langsung saat membuat paket layanan dan pada detail pesanan. Perubahan tarif oleh Admin tidak memengaruhi pesanan yang sudah dibuat sebelumnya.",
  },
  {
    q: "Apa yang terjadi jika bukti pembayaran DP simulasi ditolak oleh Admin?",
    a: "Status pesanan akan kembali ke 'Menunggu Bukti DP' beserta catatan alasan penolakan dari Admin, sehingga UMKM dapat mengunggah ulang bukti pembayaran simulasi yang sesuai.",
  },
];

export default function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-wider text-navy-800">Pertanyaan Umum</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">FAQ KampusKarya</h1>
        <p className="mt-2 text-sm text-slate-600">
          Jawaban singkat seputar pemesanan, verifikasi mahasiswa, batas revisi, dan simulasi pembayaran MVP.
        </p>
      </div>

      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {faqs.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div key={item.q}>
              <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpenIdx(open ? null : idx)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50"
              >
                <span className="text-sm font-semibold text-slate-900">{item.q}</span>
                <ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-500 transition-transform", open && "rotate-180")} />
              </button>
              {open && <div className="px-5 pb-4 text-sm leading-relaxed text-slate-600">{item.a}</div>}
            </div>
          );
        })}
      </div>

      <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 text-center">
        <p className="text-sm font-semibold text-slate-900">Masih ingin mencoba langsung alurnya?</p>
        <p className="mt-1 text-xs text-slate-600">
          Lihat katalog layanan atau masuk menggunakan akun yang tersedia untuk mengeksplorasi dashboard.
        </p>
        <div className="mt-4 flex justify-center gap-2">
          <Link href="/katalog" className={buttonClasses({ size: "sm" })}>
            Buka Katalog
          </Link>
          <Link href="/login" className={buttonClasses({ variant: "secondary", size: "sm" })}>
            Masuk Akun
          </Link>
        </div>
      </div>
    </div>
  );
}
