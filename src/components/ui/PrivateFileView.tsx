"use client";

import { useEffect, useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { authAdapter } from "@/data";
import { isPrivateFileUrl } from "@/lib/upload-policy";
import { cn, isSafeAttachmentUrl } from "@/lib/utils";

function buildPrivateRequestUrl(baseUrl: string, orderId?: string, download?: boolean): string {
  const params = new URLSearchParams();
  if (orderId) params.set("orderId", orderId);
  if (download) params.set("download", "1");
  const qs = params.toString();
  if (!qs) return baseUrl;
  return `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}${qs}`;
}

async function fetchAuthorizedBlob(url: string, orderId?: string, download?: boolean): Promise<Blob> {
  const token = await authAdapter.getIdToken();
  if (!token) {
    throw new Error("Sesi login diperlukan untuk mengakses dokumen privat.");
  }
  const target = buildPrivateRequestUrl(url, orderId, download);
  const res = await fetch(target, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(err?.error ?? "Anda tidak memiliki izin untuk membuka dokumen ini.");
  }
  return res.blob();
}

/**
 * Menampilkan gambar publik secara langsung, atau mengambil gambar privat
 * dari `/api/files/[id]` menggunakan Firebase ID Token (Bearer).
 */
export function PrivateImage({
  src,
  alt,
  orderId,
  className,
}: {
  src: string;
  alt: string;
  orderId?: string;
  className?: string;
}) {
  const isPrivate = isPrivateFileUrl(src);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isPrivate) return;
    let cancelled = false;
    let created: string | null = null;
    setFailed(false);
    setObjectUrl(null);

    fetchAuthorizedBlob(src, orderId, false)
      .then((blob) => {
        if (cancelled) return;
        created = URL.createObjectURL(blob);
        setObjectUrl(created);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [src, orderId, isPrivate]);

  if (!isPrivate) {
    if (!isSafeAttachmentUrl(src)) {
      return (
        <div
          className={cn(
            "flex items-center justify-center rounded border border-slate-200 bg-slate-100 text-slate-500",
            className,
          )}
          title="URL gambar diblokir demi keamanan"
        >
          <Lock className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    }
    return <img src={src} alt={alt} className={className} />;
  }

  if (failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded border border-slate-200 bg-slate-100 text-slate-500",
          className,
        )}
        title="Pratinjau tidak tersedia"
      >
        <Lock className="h-4 w-4" />
      </div>
    );
  }

  if (!objectUrl) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded border border-slate-200 bg-slate-50 text-slate-400",
          className,
        )}
      >
        <Loader2 className="h-4 w-4 animate-spin" />
      </div>
    );
  }

  return <img src={objectUrl} alt={alt} className={className} />;
}

/**
 * Membuka atau mengunduh dokumen privat (`/api/files/[id]`) secara terautentikasi,
 * atau membuka tautan publik/`/demo/` secara normal.
 */
export function PrivateFileLink({
  url,
  fileName,
  orderId,
  download = false,
  className,
  children,
}: {
  url: string;
  fileName?: string;
  orderId?: string;
  download?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  if (!isPrivateFileUrl(url)) {
    if (!isSafeAttachmentUrl(url)) {
      return (
        <span
          role="note"
          className={cn("inline-flex items-center gap-1.5 opacity-60 cursor-not-allowed", className)}
          title="Tautan lampiran tidak diizinkan demi keamanan"
        >
          <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Tautan lampiran diblokir demi keamanan</span>
        </span>
      );
    }
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
      </a>
    );
  }

  const handleOpen = async () => {
    setLoading(true);
    setErrMsg(null);
    try {
      const blob = await fetchAuthorizedBlob(url, orderId, download);
      const blobUrl = URL.createObjectURL(blob);
      const isInlineCapable =
        !download &&
        (blob.type === "image/jpeg" ||
          blob.type === "image/png" ||
          blob.type === "image/webp" ||
          blob.type === "application/pdf");

      if (isInlineCapable) {
        const win = window.open(blobUrl, "_blank", "noopener,noreferrer");
        if (!win) {
          const a = document.createElement("a");
          a.href = blobUrl;
          a.download = fileName || "dokumen";
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
      } else {
        const a = document.createElement("a");
        a.href = blobUrl;
        a.download = fileName || "dokumen";
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : "Gagal membuka dokumen privat.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <span className="inline-flex flex-col items-start">
      <button
        type="button"
        disabled={loading}
        onClick={() => void handleOpen()}
        className={cn("cursor-pointer disabled:opacity-60", className)}
      >
        {loading ? (
          <span className="inline-flex items-center gap-1.5">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Memuat dokumen...
          </span>
        ) : (
          children
        )}
      </button>
      {errMsg && <span className="mt-1 text-[11px] font-medium text-red-700">{errMsg}</span>}
    </span>
  );
}
