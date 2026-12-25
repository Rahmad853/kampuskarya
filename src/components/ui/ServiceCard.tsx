import Link from "next/link";
import { CheckCircle2, Clock, GraduationCap, MapPin, RefreshCw } from "lucide-react";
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
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-all hover:border-navy-200 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
        <img
          src={service.thumbnailUrl}
          alt={service.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
        {category && (
          <div className="absolute top-3 left-3">
            <Badge tone="navy" className="bg-white/95 backdrop-blur-xs">
              {category.name}
            </Badge>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-xs font-semibold text-slate-700">
              {student?.fullName ?? "Mahasiswa"}
            </span>
            {student?.verificationStatus === "verified" && (
              <span title="Mahasiswa Terverifikasi" className="inline-flex shrink-0 items-center text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
              </span>
            )}
          </div>
          {student?.verificationStatus === "verified" ? (
            <span className="shrink-0 text-[11px] font-medium text-emerald-700">Terverifikasi</span>
          ) : (
            <span className="shrink-0 text-[11px] font-medium text-slate-400">Belum verifikasi</span>
          )}
        </div>

        {(student?.university || location) && (
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500">
            {student?.university && (
              <span className="inline-flex items-center gap-1 truncate max-w-full">
                <GraduationCap className="h-3 w-3 shrink-0" />
                <span className="truncate">{student.university}</span>
              </span>
            )}
            {location && (
              <span className="inline-flex items-center gap-1 truncate max-w-full">
                <MapPin className="h-3 w-3 shrink-0" />
                <span className="truncate">{location}</span>
              </span>
            )}
          </div>
        )}

        <h3 className="mt-2 line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-navy-800">
          {service.title}
        </h3>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            Mulai {minDays} hari
          </span>
          <span className="inline-flex items-center gap-1">
            <RefreshCw className="h-3.5 w-3.5" />
            Hingga {maxRev}x revisi
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between border-t border-slate-100 pt-3.5 mt-4">
          <div>
            <StarRatingDisplay average={rating.average} count={rating.count} compact />
          </div>
          <div className="text-right">
            <p className="text-[11px] text-slate-500">Mulai dari</p>
            <p className="text-base font-bold text-navy-800">{formatRupiah(startingPrice)}</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
