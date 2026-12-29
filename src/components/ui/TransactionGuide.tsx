"use client";

import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileCheck2,
  Info,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import type { OrderStatus, Role } from "@/types";
import { cn } from "@/lib/utils";

const GUIDE_STEPS = [
  {
    num: "1",
    title: "Pilih Paket & Isi Brief",
    desc: "Harga tetap transparan, tanpa biaya admin tambahan bagi UMKM.",
    icon: ClipboardList,
  },
  {
    num: "2",
    title: "Konfirmasi Mahasiswa",
    desc: "Mahasiswa meninjau brief 12 poin lalu menerima pesanan Anda.",
    icon: UserCheck,
  },
  {
    num: "3",
    title: "Transfer DP 50% & Cek Admin",
    desc: "Unggah bukti transfer DP; Admin memverifikasi sebelum kerja dimulai.",
    icon: CreditCard,
  },
  {
    num: "4",
    title: "Terima Hasil, Revisi & Selesai",
    desc: "Periksa hasil, ajukan revisi sesuai kuota paket, lalu beri ulasan asli.",
    icon: CheckCircle2,
  },
];

export function TransactionGuideCard({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-navy-100 bg-gradient-to-br from-navy-50/80 via-white to-sky-50/50 shadow-xs",
        compact ? "p-4" : "p-5",
      )}
    >
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-navy-800 text-white">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900">
            Alur Transaksi Aman (4 Langkah)
          </h3>
          <p className="text-[11px] text-slate-600">
            Panduan singkat agar pemesanan dan pembayaran jelas sejak awal.
          </p>
        </div>
      </div>

      <ol className={cn("mt-3.5 grid gap-2.5", compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2")}>
        {GUIDE_STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <li
              key={step.num}
              className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white/90 p-2.5"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-800 text-[11px] font-bold text-white">
                {step.num}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Icon className="h-3.5 w-3.5 shrink-0 text-navy-700" aria-hidden="true" />
                  <span>{step.title}</span>
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">{step.desc}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const PROGRESS_STAGES = [
  { key: "brief", label: "Brief Dikirim", shortLabel: "1. Brief", icon: ClipboardList },
  { key: "accept", label: "Diterima Mahasiswa", shortLabel: "2. Terima", icon: UserCheck },
  { key: "dp", label: "DP & Cek Admin", shortLabel: "3. Bayar DP", icon: CreditCard },
  { key: "work", label: "Kerja & Review", shortLabel: "4. Pengerjaan", icon: FileCheck2 },
  { key: "done", label: "Selesai", shortLabel: "5. Selesai", icon: Sparkles },
];

function getStageIndex(status: OrderStatus): number {
  switch (status) {
    case "pending_acceptance":
      return 0;
    case "accepted":
    case "waiting_dp_proof":
    case "payment_verification":
      return 2;
    case "in_progress":
    case "submitted_for_review":
    case "revision_requested":
      return 3;
    case "completed":
      return 4;
    default:
      return -1;
  }
}

function getNextStepAdvice(
  status: OrderStatus,
  role: Role,
  reviewed: boolean,
): { title: string; message: string; tone: "navy" | "amber" | "emerald" | "red" } {
  if (status === "cancelled") {
    return {
      title: "Pesanan Dibatalkan",
      message: "Pesanan ini telah dibatalkan. Anda dapat membuat pesanan baru kapan saja melalui Katalog Layanan.",
      tone: "red",
    };
  }
  if (status === "rejected") {
    return {
      title: "Pesanan Ditolak Mahasiswa",
      message:
        role === "umkm"
          ? "Penyedia belum dapat mengambil pesanan ini. Silakan pilih penyedia mahasiswa terverifikasi lain di Katalog Layanan."
          : "Anda telah menolak pesanan ini. Riwayat tetap tersimpan sebagai arsip.",
      tone: "red",
    };
  }

  if (role === "umkm") {
    switch (status) {
      case "pending_acceptance":
        return {
          title: "Menunggu Konfirmasi Mahasiswa",
          message:
            "Brief 12 poin Anda sudah terkirim. Belum perlu transfer sekarang — tunggu mahasiswa menyetujui pesanan terlebih dahulu.",
          tone: "navy",
        };
      case "accepted":
      case "waiting_dp_proof":
        return {
          title: "Langkah Anda Sekarang: Unggah Bukti Pembayaran DP",
          message:
            "Mahasiswa sudah menerima pesanan! Transfer DP awal sesuai nominal di bawah, lalu unggah foto/PDF bukti transfer agar Admin dapat memverifikasi.",
          tone: "amber",
        };
      case "payment_verification":
        return {
          title: "Menunggu Verifikasi DP oleh Admin",
          message:
            "Bukti pembayaran DP Anda sudah masuk. Begitu disetujui Admin, mahasiswa langsung memulai pengerjaan pesanan Anda.",
          tone: "navy",
        };
      case "in_progress":
        return {
          title: "Pesanan Sedang Dikerjakan Mahasiswa",
          message:
            "Pembayaran DP telah terverifikasi. Mahasiswa sedang menyiapkan hasil sesuai brief Anda — Anda akan mendapat notifikasi saat hasil diunggah.",
          tone: "navy",
        };
      case "submitted_for_review":
        return {
          title: "Langkah Anda Sekarang: Periksa Hasil Pekerjaan",
          message:
            "Hasil pekerjaan sudah dikirim! Buka dan cek file hasil di bawah, lalu klik Konfirmasi Selesai jika sudah sesuai atau Ajukan Revisi sesuai kuota paket.",
          tone: "amber",
        };
      case "revision_requested":
        return {
          title: "Revisi Sedang Dikerjakan Mahasiswa",
          message:
            "Catatan revisi Anda sudah diterima mahasiswa. Tunggu unggahan versi hasil terbaru untuk ditinjau kembali.",
          tone: "navy",
        };
      case "completed":
        return reviewed
          ? {
              title: "Transaksi Selesai & Ulasan Terpublikasi",
              message: "Terima kasih telah menggunakan KampusKarya! File hasil pekerjaan tetap tersimpan aman di halaman ini.",
              tone: "emerald",
            }
          : {
              title: "Pesanan Selesai — Berikan Ulasan Asli Anda",
              message:
                "Silakan isi rating bintang dan ulasan pada bagian bawah halaman ini untuk membantu reputasi mahasiswa dan UMKM lain.",
              tone: "emerald",
            };
    }
  }

  // Student / Admin view
  switch (status) {
    case "pending_acceptance":
      return {
        title: "Langkah Anda Sekarang: Tinjau Brief & Konfirmasi Pesanan",
        message:
          "Periksa seluruh 12 poin brief dan tenggat kerja di bawah, lalu klik Terima Pesanan jika sanggup mengerjakan atau Tolak disertai alasan.",
        tone: "amber",
      };
    case "accepted":
    case "waiting_dp_proof":
      return {
        title: "Menunggu Pembayaran DP dari UMKM",
        message: "Pesanan telah Anda terima. Jangan mulai bekerja dulu sampai UMKM mengunggah bukti DP dan disetujui Admin.",
        tone: "navy",
      };
    case "payment_verification":
      return {
        title: "Admin Sedang Memverifikasi DP UMKM",
        message: "Bukti DP sudah dikirim UMKM. Anda dapat mulai mengerjakan segera setelah status berubah menjadi Sedang Dikerjakan.",
        tone: "navy",
      };
    case "in_progress":
      return {
        title: "Langkah Anda Sekarang: Kerjakan & Unggah Hasil",
        message: "DP telah diverifikasi Admin! Silakan selesaikan pekerjaan sesuai brief lalu unggah file hasil pada formulir di bawah.",
        tone: "amber",
      };
    case "submitted_for_review":
      return {
        title: "Menunggu Tinjauan UMKM",
        message: "Hasil pekerjaan Anda sedang diperiksa oleh UMKM pemesan. Pantau notifikasi jika ada konfirmasi selesai atau permintaan revisi.",
        tone: "navy",
      };
    case "revision_requested":
      return {
        title: "Langkah Anda Sekarang: Perbaiki & Unggah Versi Revisi",
        message: "Baca catatan revisi UMKM pada kotak kuning di bawah, lalu unggah file hasil perbaikan versi terbaru.",
        tone: "amber",
      };
    case "completed":
      return {
        title: "Pesanan Selesai & Pendapatan Tercatat",
        message: "Selamat! Pesanan telah dikonfirmasi selesai oleh UMKM dan riwayat proyek Anda bertambah.",
        tone: "emerald",
      };
    default:
      return {
        title: "Status Pesanan",
        message: "Pantau seluruh riwayat transaksi dan status pesanan pada halaman ini.",
        tone: "navy",
      };
  }
}

export function OrderProgressStepper({
  status,
  role,
  reviewed = false,
}: {
  status: OrderStatus;
  role: Role;
  reviewed?: boolean;
}) {
  const activeIdx = getStageIndex(status);
  const isTerminated = status === "cancelled" || status === "rejected";
  const advice = getNextStepAdvice(status, role, reviewed);

  const bannerStyles = {
    navy: "border-navy-200 bg-navy-50/70 text-navy-950",
    amber: "border-amber-300 bg-amber-50/80 text-amber-950",
    emerald: "border-emerald-300 bg-emerald-50/80 text-emerald-950",
    red: "border-red-200 bg-red-50/80 text-red-950",
  }[advice.tone];

  const iconStyles = {
    navy: "bg-navy-800 text-white",
    amber: "bg-amber-600 text-white",
    emerald: "bg-emerald-600 text-white",
    red: "bg-red-600 text-white",
  }[advice.tone];

  return (
    <div className="space-y-3">
      {!isTerminated && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Progres Transaksi</p>
            <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-[11px] font-semibold text-navy-800">
              Tahap {Math.min(activeIdx + 1, 5)} dari 5
            </span>
          </div>
          <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
            {PROGRESS_STAGES.map((stage, idx) => {
              const isCompleted = activeIdx > idx || (activeIdx === 4 && idx === 4);
              const isCurrent = activeIdx === idx && activeIdx !== 4;
              return (
                <li key={stage.key} className="flex flex-col items-center text-center">
                  <div className="flex w-full items-center">
                    <div
                      className={cn(
                        "h-0.5 flex-1",
                        idx === 0 ? "bg-transparent" : isCompleted || isCurrent ? "bg-navy-700" : "bg-slate-200",
                      )}
                    />
                    <div
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors",
                        isCompleted
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : isCurrent
                            ? "border-navy-800 bg-navy-800 text-white ring-4 ring-navy-100"
                            : "border-slate-200 bg-white text-slate-400",
                      )}
                    >
                      {isCompleted ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                    </div>
                    <div
                      className={cn(
                        "h-0.5 flex-1",
                        idx === PROGRESS_STAGES.length - 1
                          ? "bg-transparent"
                          : isCompleted
                            ? "bg-navy-700"
                            : "bg-slate-200",
                      )}
                    />
                  </div>
                  <span
                    className={cn(
                      "mt-1.5 hidden text-[11px] font-semibold sm:block",
                      isCompleted ? "text-emerald-800" : isCurrent ? "text-navy-900" : "text-slate-400",
                    )}
                  >
                    {stage.label}
                  </span>
                  <span
                    className={cn(
                      "mt-1.5 text-[10px] font-semibold sm:hidden",
                      isCompleted ? "text-emerald-800" : isCurrent ? "text-navy-900" : "text-slate-400",
                    )}
                  >
                    {stage.shortLabel}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <div className={cn("flex items-start gap-3 rounded-2xl border p-4 shadow-xs", bannerStyles)}>
        <div className={cn("mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl", iconStyles)}>
          {isTerminated ? (
            <AlertCircle className="h-4 w-4" aria-hidden="true" />
          ) : advice.tone === "emerald" ? (
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          ) : advice.tone === "amber" ? (
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Info className="h-4 w-4" aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold">{advice.title}</p>
          <p className="mt-0.5 text-xs leading-relaxed opacity-90">{advice.message}</p>
        </div>
      </div>
    </div>
  );
}
