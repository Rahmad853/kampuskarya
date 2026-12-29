import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Clock, GraduationCap, MapPin, RefreshCw } from "lucide-react";
import { formatRupiah } from "@/lib/utils";
import type { ServiceListing } from "@/types";
import { Badge } from "./Badge";
import { StarRatingDisplay } from "./StarRating";

export function ServiceCard({
  listing,
  href,
}: {
  listing: ServiceListing;
  href?: string;
}) {
  const { service, student, category, rating, startingPrice } = listing;
  const minDays = service.packages.length > 0 ? Math.min(...service.packages.map((p) => p.durationDays)) : 0;
  const maxRev = service.packages.length > 0 ? Math.max(...service.packages.map((p) => p.revisions)) : 0;
  const target = href ?? `/layanan/${service.id}`;
  const location = [student?.city, student?.province].filter(Boolean).join(", ");

  return (
    <Link
      href={target}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-navy-300 hover:shadow-lg"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <img
          src={service.thumbnailUrl}
          alt={service.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-900/35 to-transparent" />
        {category && (
          <div className="absolute top-3 left-3">
            <Badge tone="navy" className="border border-white/60 bg-white/95 shadow-xs backdrop-blur-xs">
              {category.name}
            </Badge>
          </div>
        )}
        {student?.verificationStatus === "verified" && (
          <div className="absolute top-3 right-3">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/95 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs backdrop-blur-xs">
              <CheckCircle2 className="h-3 w-3" />
              Terverifikasi
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-xs font-bold text-slate-800">
              {student?.fullName ?? "Mahasiswa"}
            </span>
          </div>
          {student?.verificationStatus !== "verified" && (
            <span className="shrink-0 text-[11px] font-medium text-slate-400">Belum verifikasi</span>
          )}
        </div>

        {(student?.university || location) && (
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500">
            {student?.university && (
              <span className="inline-flex max-w-full items-center gap-1 truncate">
                <GraduationCap className="h-3 w-3 shrink-0 text-navy-600" />
                <span className="truncate">{student.university}</span>
              </span>
            )}
            {location && (
              <span className="inline-flex max-w-full items-center gap-1 truncate">
                <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                <span className="truncate">{location}</span>
              </span>
            )}
          </div>
        )}

        <h3 className="mt-2.5 line-clamp-2 text-[15px] font-bold leading-snug text-slate-900 transition-colors group-hover:text-navy-800">
          {service.title}
        </h3>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1">
            <Clock className="h-3 w-3 text-navy-700" />
            Mulai {minDays} hari
          </span>
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1">
            <RefreshCw className="h-3 w-3 text-navy-700" />
            Hingga {maxRev}x revisi
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between border-t border-slate-100 pt-3.5 mt-4">
          <div className="space-y-1">
            <StarRatingDisplay average={rating.average} count={rating.count} compact />
            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-navy-700 group-hover:underline">
              Lihat Paket
              <ArrowUpRight className="h-3 w-3" />
            </span>
          </div>
          <div className="rounded-xl bg-navy-50/90 px-3 py-1.5 text-right">
            <p className="text-[10px] font-medium uppercase tracking-wide text-navy-700/80">Mulai dari</p>
            <p className="text-base font-extrabold text-navy-900">{formatRupiah(startingPrice)}</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
