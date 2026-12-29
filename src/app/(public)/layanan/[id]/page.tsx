"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Check, Clock, GraduationCap, MapPin, RefreshCw, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getServiceDetail, type ServiceDetailData } from "@/services/catalog.service";
import { cn, errorMessage, formatDate, formatRupiah } from "@/lib/utils";
import { Badge, VerificationBadge } from "@/components/ui/Badge";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StarRatingDisplay } from "@/components/ui/StarRating";
import { Avatar, EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { SimulationNotice } from "@/components/ui/Notices";
import { TransactionGuideCard } from "@/components/ui/TransactionGuide";

export default function ServiceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [data, setData] = useState<ServiceDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPkgId, setSelectedPkgId] = useState<string>("");
  const [activeImage, setActiveImage] = useState<string>("");

  const load = useCallback(async () => {
    if (!params?.id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getServiceDetail(params.id);
      setData(res);
      if (res) {
        setSelectedPkgId(res.service.packages[0]?.id ?? "");
        setActiveImage(res.service.thumbnailUrl);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [params?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <LoadingState message="Memuat detail layanan..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <ErrorState message={error} onRetry={() => void load()} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <EmptyState
          title="Layanan tidak ditemukan"
          description="Layanan mungkin sudah dihapus atau dinonaktifkan."
          action={
            <Link href="/katalog" className={buttonClasses({ variant: "secondary" })}>
              Kembali ke Katalog
            </Link>
          }
        />
      </div>
    );
  }

  const { service, student, category, reviews, rating } = data;
  const selectedPkg = service.packages.find((p) => p.id === selectedPkgId) ?? service.packages[0];
  const gallery = Array.from(new Set([service.thumbnailUrl, ...service.galleryUrls].filter(Boolean)));
  const dpAmount = selectedPkg ? Math.round((selectedPkg.price * selectedPkg.dpPercent) / 100) : 0;

  const handleOrder = () => {
    if (!selectedPkg) return;
    const target = `/dashboard/umkm/pesanan/baru?serviceId=${service.id}&packageId=${selectedPkg.id}`;
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(target)}`);
      return;
    }
    if (user.role !== "umkm") {
      router.push("/dashboard");
      return;
    }
    router.push(target);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/katalog"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Katalog
      </Link>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Gallery, Description, Student, Reviews */}
        <div className="space-y-6 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {category && <Badge tone="navy">{category.name}</Badge>}
              {service.status !== "active" && <Badge tone="danger">Tidak Aktif</Badge>}
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {service.title}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <StarRatingDisplay average={rating.average} count={rating.count} />
              {student && (
                <Link href={`/mahasiswa/${student.id}`} className="font-semibold text-navy-800 hover:underline">
                  Oleh {student.fullName}
                </Link>
              )}
            </div>
          </div>

          {/* Image Gallery */}
          <div className="space-y-3">
            <div className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <img src={activeImage || service.thumbnailUrl} alt={service.title} className="h-full w-full object-cover" />
            </div>
            {gallery.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {gallery.map((url, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImage(url)}
                    className={cn(
                      "h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2",
                      activeImage === url ? "border-navy-800" : "border-slate-200 opacity-75 hover:opacity-100",
                    )}
                  >
                    <img src={url} alt={`Pratinjau ${idx + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <Card>
            <CardHeader>
              <CardTitle>Deskripsi Layanan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{service.description}</p>
              {service.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {service.tags.map((t) => (
                    <span key={t} className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Student Summary */}
          {student && (
            <Card>
              <CardHeader>
                <CardTitle>Tentang Penyedia Jasa</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <Avatar name={student.fullName} src={student.photoURL} size="lg" />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/mahasiswa/${student.id}`}
                        className="text-base font-bold text-slate-900 hover:text-navy-800 hover:underline"
                      >
                        {student.fullName}
                      </Link>
                      <VerificationBadge status={student.verificationStatus} />
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <GraduationCap className="h-3.5 w-3.5" />
                        {student.major}
                        {student.faculty ? `, ${student.faculty}` : ""} • {student.university}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {[student.city, student.province].filter(Boolean).join(", ")}
                      </span>
                    </div>
                    <p className="mt-2.5 text-sm text-slate-600">{student.bio}</p>
                    <div className="mt-3">
                      <Link href={`/mahasiswa/${student.id}`} className={buttonClasses({ variant: "secondary", size: "sm" })}>
                        Lihat Profil &amp; Portofolio Mahasiswa
                      </Link>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Real Reviews */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Ulasan Pelanggan</CardTitle>
                <StarRatingDisplay average={rating.average} count={rating.count} />
              </div>
            </CardHeader>
            <CardContent>
              {reviews.length === 0 ? (
                <p className="py-4 text-center text-sm text-slate-500">
                  Layanan ini belum memiliki ulasan. Ulasan hanya dapat ditulis oleh UMKM yang telah menyelesaikan
                  pesanan.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">{rev.reviewerName}</p>
                        <span className="text-xs text-slate-500">{formatDate(rev.createdAt)}</span>
                      </div>
                      <div className="mt-1">
                        <StarRatingDisplay average={rev.rating} count={1} showCount={false} />
                      </div>
                      <p className="mt-2 text-sm text-slate-700">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Sticky Package Selector */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 space-y-4">
            <Card>
              <div className="grid border-b border-slate-200" style={{ gridTemplateColumns: `repeat(${service.packages.length}, minmax(0, 1fr))` }}>
                {service.packages.map((pkg) => {
                  const active = pkg.id === selectedPkg?.id;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPkgId(pkg.id)}
                      className={cn(
                        "px-3 py-3 text-center text-xs font-semibold transition-colors border-b-2",
                        active
                          ? "border-navy-800 bg-navy-50/50 text-navy-900"
                          : "border-transparent text-slate-600 hover:bg-slate-50",
                      )}
                    >
                      {pkg.name}
                    </button>
                  );
                })}
              </div>

              {selectedPkg && (
                <CardContent className="space-y-4 pt-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-base font-bold text-slate-900">{selectedPkg.name}</h2>
                    <p className="text-2xl font-extrabold text-navy-800">{formatRupiah(selectedPkg.price)}</p>
                  </div>
                  <p className="text-sm text-slate-600">{selectedPkg.description}</p>

                  <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs">
                    <div className="flex items-center gap-2 text-slate-700">
                      <Clock className="h-4 w-4 text-navy-800" />
                      <div>
                        <p className="text-slate-500">Estimasi</p>
                        <p className="font-semibold">{selectedPkg.durationDays} hari kerja</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-slate-700">
                      <RefreshCw className="h-4 w-4 text-navy-800" />
                      <div>
                        <p className="text-slate-500">Batas Revisi</p>
                        <p className="font-semibold">Maks. {selectedPkg.revisions} kali</p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Cakupan Paket</p>
                    <ul className="mt-2 space-y-2">
                      {selectedPkg.features.map((f, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span>DP Awal ({selectedPkg.dpPercent}%)</span>
                      <span className="font-bold text-slate-900">{formatRupiah(dpAmount)}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Unggah bukti pembayaran DP setelah pesanan diterima oleh mahasiswa.
                    </p>
                  </div>

                  {user && user.role !== "umkm" ? (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-600">
                      Pemesanan layanan hanya dapat dilakukan menggunakan akun <strong>UMKM</strong>.
                    </div>
                  ) : (
                    <Button
                      size="lg"
                      className="w-full"
                      disabled={service.status !== "active"}
                      onClick={handleOrder}
                    >
                      {user ? "Pesan Paket & Isi Brief" : "Masuk sebagai UMKM untuk Memesan"}
                    </Button>
                  )}

                  <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
                    <ShieldCheck className="h-4 w-4 text-navy-700" />
                    <span>Brief kerja terstruktur &amp; riwayat revisi tercatat</span>
                  </div>
                </CardContent>
              )}
            </Card>

            <TransactionGuideCard compact />

            <SimulationNotice compact />
          </div>
        </div>
      </div>
    </div>
  );
}
