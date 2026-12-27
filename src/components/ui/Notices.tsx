"use client";

import { FlaskConical, Info } from "lucide-react";
import { FIREBASE_REQUESTED_BUT_MISSING, IS_DEMO } from "@/lib/env";

export function DemoBanner() {
  if (!IS_DEMO) return null;
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-950">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 shrink-0 text-amber-700" />
          <span className="font-semibold">MODE DEMO LOKAL:</span>
          <span>
            Data contoh tersimpan di browser ini (bukan sistem produksi).
            {FIREBASE_REQUESTED_BUT_MISSING && " Konfigurasi Firebase belum terisi di .env.local."}
          </span>
        </div>
        <span className="font-medium text-amber-800">
          Pembayaran &amp; akun contoh hanya untuk pengujian MVP
        </span>
      </div>
    </div>
  );
}

export function SimulationNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-slate-800">
      <div className="flex items-start gap-3">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-navy-700" />
        <div className="text-sm">
          <p className="font-semibold text-slate-900">
            Pembayaran DP Bertahap (Verifikasi Manual Admin)
          </p>
          {!compact && (
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Pembayaran uang muka (DP) dilakukan melalui transfer lalu bukti pembayaran diunggah untuk diverifikasi
              secara manual oleh Admin sebelum pengerjaan dimulai. Tahap ini belum menggunakan payment gateway otomatis.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
