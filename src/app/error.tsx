"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log internal untuk diagnosis developer; jangan pernah tampilkan error.message mentah ke pengguna akhir
    if (process.env.NODE_ENV !== "production") {
      console.error("[route-error]", error);
    }
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-red-50 text-red-700">
        <AlertTriangle className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="mt-5 text-xl font-bold text-slate-900">Terjadi kesalahan pada halaman</h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        Maaf, terjadi kendala tak terduga saat memuat halaman ini. Silakan coba muat ulang beberapa saat lagi.
      </p>
      {error.digest && (
        <p className="mt-2 font-mono text-xs text-slate-400">Kode referensi: {error.digest}</p>
      )}
      <button
        type="button"
        onClick={reset}
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-navy-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Coba Lagi
      </button>
    </div>
  );
}
