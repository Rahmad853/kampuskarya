"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, CheckCircle2, Clock, Inbox, ShieldCheck, Wallet } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveOrderCommission } from "@/lib/commission";
import { ACTIVE_WORK_STATUSES } from "@/lib/order-status";
import { errorMessage, formatDate, formatRupiah, sum } from "@/lib/utils";
import { computeRatingSummary } from "@/services/helpers";
import { listOrdersForStudent, listReviewsForStudent } from "@/services/order.service";
import type { Order, Review } from "@/types";
import { OrderStatusBadge, VerificationBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, PageHeader, StatCard } from "@/components/ui/Card";
import { StarRatingDisplay } from "@/components/ui/StarRating";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";

export default function StudentDashboardHome() {
  const { user, studentProfile } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [ords, revs] = await Promise.all([listOrdersForStudent(user), listReviewsForStudent(user)]);
      setOrders(ords);
      setReviews(revs);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingState message="Memuat dashboard mahasiswa..." />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  const incoming = orders.filter((o) => o.status === "pending_acceptance");
  const active = orders.filter((o) => ACTIVE_WORK_STATUSES.includes(o.status));
  const completed = orders.filter((o) => o.status === "completed");
  const resolvedList = orders.map((o) => ({ order: o, comm: resolveOrderCommission(o) }));
  const earnedNet = sum(
    resolvedList.filter((x) => x.comm.commissionStatus === "earned").map((x) => x.comm.studentNetAmount),
  );
  const earnedCommission = sum(
    resolvedList.filter((x) => x.comm.commissionStatus === "earned").map((x) => x.comm.effectiveCommissionAmount),
  );
  const estimatedNet = sum(
    resolvedList.filter((x) => x.comm.commissionStatus === "estimated").map((x) => x.comm.studentNetAmount),
  );
  const estimatedCommission = sum(
    resolvedList.filter((x) => x.comm.commissionStatus === "estimated").map((x) => x.comm.baseCommissionAmount),
  );
  const rating = computeRatingSummary(reviews);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Halo, ${studentProfile?.fullName || user?.displayName}`}
        description="Kelola layanan, portofolio, pesanan masuk, dan hasil pekerjaan Anda."
        actions={
          <div className="flex items-center gap-2">
            {studentProfile && <VerificationBadge status={studentProfile.verificationStatus} />}
            <Link href="/dashboard/mahasiswa/layanan">
              <Button size="sm">Kelola Paket Layanan</Button>
            </Link>
          </div>
        }
      />

      {studentProfile && studentProfile.verificationStatus !== "verified" && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="text-sm font-bold text-amber-950">
                Status Verifikasi: {studentProfile.verificationStatus === "pending" ? "Menunggu Pemeriksaan Admin" : "Belum Terverifikasi"}
              </p>
              <p className="text-xs text-amber-900">
                {studentProfile.verificationStatus === "pending"
                  ? "Pengajuan verifikasi Anda sedang diperiksa oleh Admin."
                  : "Lengkapi data kampus & unggah KTM agar mendapatkan lencana Terverifikasi yang meningkatkan kepercayaan UMKM."}
              </p>
            </div>
          </div>
          <Link href="/dashboard/mahasiswa/profil">
            <Button size="sm" variant="secondary">
              Buka Profil &amp; Verifikasi
            </Button>
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Pesanan Masuk" value={incoming.length} hint="Menunggu konfirmasi Anda" icon={<Inbox className="h-5 w-5" />} />
        <StatCard label="Pekerjaan Berlangsung" value={active.length} icon={<Briefcase className="h-5 w-5" />} />
        <StatCard label="Pekerjaan Selesai" value={completed.length} icon={<CheckCircle2 className="h-5 w-5" />} />
        <StatCard
          label="Pendapatan Diperoleh (Bersih)"
          value={formatRupiah(earnedNet)}
          hint={`Setelah komisi ${formatRupiah(earnedCommission)}`}
          icon={<Wallet className="h-5 w-5" />}
        />
        <StatCard
          label="Pendapatan Estimasi"
          value={formatRupiah(estimatedNet)}
          hint={`Estimasi komisi ${formatRupiah(estimatedCommission)}`}
          icon={<Clock className="h-5 w-5" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Pesanan Perlu Tindakan</CardTitle>
            <Link href="/dashboard/mahasiswa/pesanan" className="text-xs font-semibold text-navy-800 hover:underline">
              Semua Pesanan &rarr;
            </Link>
          </CardHeader>
          <CardContent>
            {orders.length === 0 ? (
              <EmptyState title="Belum ada pesanan" description="Pastikan paket layanan Anda aktif dan portofolio lengkap." />
            ) : (
              <div className="divide-y divide-slate-100">
                {orders.slice(0, 6).map((o) => (
                  <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <Link
                        href={`/dashboard/mahasiswa/pesanan/${o.id}`}
                        className="text-sm font-semibold text-slate-900 hover:text-navy-800 hover:underline"
                      >
                        {o.code} — {o.serviceTitle}
                      </Link>
                      <p className="text-xs text-slate-500">
                        UMKM: {o.umkmName} • Tenggat {formatDate(o.deadline)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <OrderStatusBadge status={o.status} />
                      <Link href={`/dashboard/mahasiswa/pesanan/${o.id}`}>
                        <Button variant="secondary" size="sm">
                          Buka
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Reputasi &amp; Ulasan</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-slate-50 p-4">
              <StarRatingDisplay average={rating.average} count={rating.count} />
              <p className="mt-1.5 text-xs text-slate-500">
                Rating dihitung murni dari ulasan pesanan yang selesai.
              </p>
            </div>
            <Link href={`/mahasiswa/${user?.id ?? ""}`}>
              <Button variant="secondary" size="sm" className="w-full">
                Lihat Halaman Profil Publik
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
