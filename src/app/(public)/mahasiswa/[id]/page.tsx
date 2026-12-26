"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, GraduationCap, MapPin } from "lucide-react";
import { getStudentPublicDetail, type StudentPublicDetail } from "@/services/catalog.service";
import { errorMessage, formatDate } from "@/lib/utils";
import type { Portfolio } from "@/types";
import { Badge, VerificationBadge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { ServiceCard } from "@/components/ui/ServiceCard";
import { StarRatingDisplay } from "@/components/ui/StarRating";
import { Avatar, EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";

export default function StudentPublicProfilePage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<StudentPublicDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previewPortfolio, setPreviewPortfolio] = useState<Portfolio | null>(null);

  const load = useCallback(async () => {
    if (!params?.id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getStudentPublicDetail(params.id);
      setData(res);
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
        <LoadingState message="Memuat profil mahasiswa..." />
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
          title="Profil mahasiswa tidak ditemukan"
          action={
            <Link href="/katalog" className={buttonClasses({ variant: "secondary" })}>
              Kembali ke Katalog
            </Link>
          }
        />
      </div>
    );
  }

  const { profile, portfolios, services, reviews, rating, categories } = data;
  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/katalog"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-800"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke Katalog
      </Link>

      {/* Profile Header */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <Avatar name={profile.fullName} src={profile.photoURL} size="xl" />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-slate-900">{profile.fullName}</h1>
                <VerificationBadge status={profile.verificationStatus} />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4 text-navy-800" />
                  {profile.major}
                  {profile.faculty ? `, ${profile.faculty}` : ""} — {profile.university}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-navy-800" />
                  {[profile.city, profile.province].filter(Boolean).join(", ")}
                </span>
              </div>

              <div className="mt-2.5">
                <StarRatingDisplay average={rating.average} count={rating.count} />
              </div>

              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-700">
                {profile.bio || "Mahasiswa belum menambahkan deskripsi profil."}
              </p>

              {profile.skills.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {profile.skills.map((skill) => (
                    <Badge key={skill} tone="navy">
                      {skill}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Portofolio */}
      <section>
        <h2 className="text-xl font-bold text-slate-900">Galeri Portofolio ({portfolios.length})</h2>
        <p className="mt-1 text-sm text-slate-600">Contoh karya yang pernah dikerjakan oleh mahasiswa.</p>
        {portfolios.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="Belum ada portofolio" description="Mahasiswa belum mengunggah karya portofolio." />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {portfolios.map((pf) => (
              <button
                key={pf.id}
                type="button"
                onClick={() => setPreviewPortfolio(pf)}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition-all hover:border-navy-300 hover:shadow-sm"
              >
                <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                  <img
                    src={pf.imageUrls[0]}
                    alt={pf.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="neutral">{catMap.get(pf.categoryId) ?? "Karya"}</Badge>
                    {pf.projectYear && <span className="text-xs font-medium text-slate-600">{pf.projectYear}</span>}
                  </div>
                  <h3 className="mt-2 font-bold text-slate-900 group-hover:text-navy-800">{pf.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600">{pf.description}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Layanan */}
      <section>
        <h2 className="text-xl font-bold text-slate-900">Layanan yang Ditawarkan ({services.length})</h2>
        {services.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="Belum ada layanan aktif" />
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((listing) => (
              <ServiceCard key={listing.service.id} listing={listing} />
            ))}
          </div>
        )}
      </section>

      {/* Ulasan */}
      <section>
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Ulasan Pelanggan</CardTitle>
              <StarRatingDisplay average={rating.average} count={rating.count} />
            </div>
          </CardHeader>
          <CardContent>
            {reviews.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500">Belum memiliki ulasan.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{rev.reviewerName}</p>
                        <p className="text-xs text-slate-500">{rev.serviceTitle}</p>
                      </div>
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
      </section>

      <Modal
        open={Boolean(previewPortfolio)}
        onClose={() => setPreviewPortfolio(null)}
        title={previewPortfolio?.title ?? "Detail Portofolio"}
        size="lg"
      >
        {previewPortfolio && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3">
              {previewPortfolio.imageUrls.map((url, idx) => (
                <img
                  key={idx}
                  src={url}
                  alt={`${previewPortfolio.title} ${idx + 1}`}
                  className="w-full rounded-lg border border-slate-200 object-contain max-h-[60vh] bg-slate-50"
                />
              ))}
            </div>
            <p className="text-sm leading-relaxed text-slate-700">{previewPortfolio.description}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
