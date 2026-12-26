"use client";

import { AlertCircle, Inbox, RotateCcw } from "lucide-react";
import { cn, initials } from "@/lib/utils";
import { Button } from "./Button";

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h2 className="mt-4 text-base font-semibold text-slate-900">{title}</h2>
      {description && <p className="mt-1 max-w-md text-sm text-slate-600">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Skeleton loading bersih agar transisi data terasa cepat & stabil tanpa mengubah identitas visual. */
export function LoadingState({
  message = "Memuat data...",
  variant = "rows",
}: {
  message?: string;
  variant?: "rows" | "cards" | "compact";
}) {
  if (variant === "compact") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="animate-pulse space-y-3">
          <div className="h-4 w-2/5 rounded bg-slate-200" />
          <div className="h-3 w-4/5 rounded bg-slate-100" />
          <div className="h-3 w-3/5 rounded bg-slate-100" />
        </div>
        <p className="mt-4 text-xs font-medium text-slate-600">{message}</p>
      </div>
    );
  }

  if (variant === "cards") {
    return (
      <div role="status" aria-live="polite" className="space-y-4">
        <span className="sr-only">{message}</span>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="aspect-[16/10] w-full animate-pulse bg-slate-200" />
              <div className="space-y-3 p-4 animate-pulse">
                <div className="h-3 w-1/3 rounded bg-slate-200" />
                <div className="h-4 w-5/6 rounded bg-slate-200" />
                <div className="h-3 w-2/3 rounded bg-slate-100" />
                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="h-4 w-24 rounded bg-slate-200" />
                  <div className="h-3 w-16 rounded bg-slate-100" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div role="status" aria-live="polite" className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="animate-pulse space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="h-4 w-44 rounded bg-slate-200" />
          <div className="h-4 w-24 rounded bg-slate-100" />
        </div>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center justify-between gap-4 border-t border-slate-100 pt-4">
            <div className="space-y-2 flex-1">
              <div className="h-3.5 w-3/5 rounded bg-slate-200" />
              <div className="h-3 w-2/5 rounded bg-slate-100" />
            </div>
            <div className="h-6 w-20 rounded-full bg-slate-200" />
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs font-medium text-slate-600">{message}</p>
    </div>
  );
}

export function ErrorState({
  title = "Gagal memuat data",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/70 px-6 py-10 text-center"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-100 text-red-700">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-3 text-base font-semibold text-red-900">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-red-800">{message}</p>
      <Button
        variant="secondary"
        size="sm"
        className="mt-4"
        onClick={onRetry ?? (() => window.location.reload())}
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Coba Lagi
      </Button>
    </div>
  );
}

export function Avatar({
  name,
  src,
  size = "md",
  className,
}: {
  name: string;
  src?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-14 w-14 text-base",
    xl: "h-20 w-20 text-xl",
  }[size];

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn("rounded-full border border-slate-200 object-cover bg-slate-100 shrink-0", sizes, className)}
      />
    );
  }
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-navy-800 font-semibold text-white",
        sizes,
        className,
      )}
    >
      {initials(name)}
    </div>
  );
}
