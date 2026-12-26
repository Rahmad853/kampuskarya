"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, CreditCard, ShoppingBag } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ACTIVE_WORK_STATUSES } from "@/lib/order-status";
import { errorMessage, formatDate, formatRupiah } from "@/lib/utils";
import { listOrdersForUmkm } from "@/services/order.service";
import type { Order } from "@/types";
import { OrderStatusBadge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, PageHeader, StatCard } from "@/components/ui/Card";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";

export default function UmkmDashboardHome() {
  const { user, umkmProfile } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setOrders(await listOrdersForUmkm(user));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingState message="Memuat ringkasan dashboard UMKM..." />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  const waitingDp = orders.filter((o) => o.status === "waiting_dp_proof");
  const needReview = orders.filter((o) => o.status === "submitted_for_review");
  const activeWork = orders.filter((o) => ACTIVE_WORK_STATUSES.includes(o.status));
  const completed = orders.filter((o) => o.status === "completed");

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Halo, ${umkmProfile?.businessName || user?.displayName}`}
        description="Pantau status pesanan layanan digital, pembayaran DP simulasi, dan hasil pekerjaan Anda."
        actions={
          <Link href="/dashboard/umkm/jelajahi" className={buttonClasses()}>
            Jelajahi Layanan
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />

      {!umkmProfile?.businessType && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-navy-100 bg-navy-50 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-navy-900">Lengkapi Profil Usaha Anda</p>
            <p className="text-xs text-slate-600">
              Profil usaha yang lengkap membantu mahasiswa memahami konteks bisnis Anda saat mengerjakan brief.
            </p>
          </div>
          <Link href="/dashboard/umkm/profil" className={buttonClasses({ size: "sm" })}>
            Lengkapi Profil
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Pesanan" value={orders.length} icon={<ShoppingBag className="h-5 w-5" />} />
        <StatCard
          label="Menunggu Bukti DP"
          value={waitingDp.length}
          hint="Perlu unggah bukti simulasi"
          icon={<CreditCard className="h-5 w-5" />}
        />
        <StatCard
          label="Sedang Berlangsung"
          value={activeWork.length}
          hint={`${needReview.length} menunggu review Anda`}
          icon={<Clock className="h-5 w-5" />}
        />
        <StatCard label="Pesanan Selesai" value={completed.length} icon={<CheckCircle2 className="h-5 w-5" />} />
      </div>

      {(waitingDp.length > 0 || needReview.length > 0) && (
        <Card className="border-amber-200 bg-amber-50/40">
          <CardHeader className="border-amber-200/70">
            <CardTitle className="text-sm">Perlu Tindakan Anda</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {waitingDp.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-3 border border-amber-200">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {o.code} — {o.serviceTitle}
                  </p>
                  <p className="text-xs text-slate-600">
                    Unggah bukti DP simulasi sebesar <strong>{formatRupiah(o.dpAmount)}</strong> agar pekerjaan dapat dimulai.
                  </p>
                </div>
                <Link href={`/dashboard/umkm/pesanan/${o.id}`} className={buttonClasses({ size: "sm" })}>
                  Unggah Bukti DP
                </Link>
              </div>
            ))}
            {needReview.map((o) => (
              <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-white p-3 border border-blue-200">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {o.code} — {o.serviceTitle}
                  </p>
                  <p className="text-xs text-slate-600">
                    Mahasiswa telah mengunggah hasil pekerjaan. Tinjau untuk konfirmasi selesai atau ajukan revisi.
                  </p>
                </div>
                <Link href={`/dashboard/umkm/pesanan/${o.id}`} className={buttonClasses({ size: "sm" })}>
                  Tinjau Hasil
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Pesanan Terbaru</CardTitle>
          <Link href="/dashboard/umkm/pesanan" className="text-xs font-semibold text-navy-800 hover:underline">
            Lihat Semua &rarr;
          </Link>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <EmptyState
              title="Belum ada pesanan"
              description="Mulai pesan layanan digital dari mahasiswa terverifikasi."
              action={
                <Link href="/dashboard/umkm/jelajahi" className={buttonClasses({ size: "sm" })}>
                  Jelajahi Katalog
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {orders.slice(0, 5).map((o) => (
                <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <Link
                      href={`/dashboard/umkm/pesanan/${o.id}`}
                      className="text-sm font-semibold text-slate-900 hover:text-navy-800 hover:underline"
                    >
                      {o.serviceTitle}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {o.code} • {o.studentName} • Tenggat {formatDate(o.deadline)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-slate-900">{formatRupiah(o.totalPrice)}</span>
                    <OrderStatusBadge status={o.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
