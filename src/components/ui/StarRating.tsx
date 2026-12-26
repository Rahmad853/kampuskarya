"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function StarRatingDisplay({
  average,
  count,
  compact = false,
  showCount = true,
}: {
  average: number;
  count: number;
  compact?: boolean;
  showCount?: boolean;
}) {
  if (count === 0) {
    return <span className="text-xs font-medium text-slate-600">Belum memiliki ulasan</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-800">
      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
      <span>{average.toFixed(1)}</span>
      {showCount && (
        <span className="font-normal text-slate-600">
          {compact ? `(${count})` : `(${count} ulasan)`}
        </span>
      )}
    </span>
  );
}

export function StarRatingInput({
  value,
  onChange,
}: {
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating bintang">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={star === value}
          onClick={() => onChange(star)}
          aria-label={`Beri ${star} bintang`}
          className="rounded p-1 hover:bg-slate-100"
        >
          <Star
            className={cn(
              "h-6 w-6 transition-colors",
              star <= value ? "fill-amber-400 text-amber-500" : "text-slate-300",
            )}
          />
        </button>
      ))}
      <span className="ml-2 text-sm font-semibold text-slate-700">{value} / 5</span>
    </div>
  );
}
