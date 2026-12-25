"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-red-50 text-red-700">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h1 className="mt-5 text-xl font-bold text-slate-900">Terjadi kesalahan pada halaman</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        {error.message || "Maaf, terjadi kendala tak terduga saat memuat halaman ini."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-navy-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"
      >
        <RotateCcw className="h-4 w-4" />
        Muat Ulang Halaman
      </button>
    </div>
  );
}
