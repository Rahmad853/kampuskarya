"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, CreditCard, Package, Percent, ShieldCheck, ShoppingBag, Users } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { errorMessage, formatDate, formatRupiah } from "@/lib/utils";
import { getAdminDashboardStats } from "@/services/admin.service";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, PageHeader, StatCard } from "@/components/ui/Card";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";

export default function AdminDashboardHome() {
  const { user } = useAuth();
  const [data, setData] = useState<Awaited<ReturnType<typeof getAdminDashboardStats>> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setData(await getAdminDashboardStats(user));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingState message="Memuat statistik platform..." />;
  if (error || !data) return <ErrorState message={error ?? "Gagal memuat data."} onRetry={() => void load()} />;

  const { stats, pendingPaymentsList, pendingStudentsList, recentLogs } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard Statistik Admin"
        description="Ringkasan pengguna, verifikasi mahasiswa, katalog layanan, pesanan, dan simulasi pembayaran DP."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Total Pengguna"
          value={stats.totalUsers}
          hint={`${stats.totalUmkm} UMKM • ${stats.totalStudents} Mahasiswa`}
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label="Verifikasi Mahasiswa"
          value={`${stats.verifiedStudents} Terverifikasi`}
          hint={`${stats.pendingVerifications} menunggu pemeriksaan`}
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        <StatCard
          label="Layanan Aktif"
          value={stats.activeServices}
          hint="Tampil di katalog publik"
          icon={<Package className="h-5 w-5" />}
        />
        <StatCard
          label="Total Pesanan"
          value={stats.totalOrders}
          hint={`${stats.activeWorkOrders} sedang dikerjakan • ${stats.completedOrders} selesai`}
          icon={<ShoppingBag className="h-5 w-5" />}
        />
        <StatCard
          label="Pembayaran Simulasi Menunggu"
          value={stats.pendingPayments}
          hint="Perlu verifikasi Admin"
          icon={<CreditCard className="h-5 w-5" />}
        />
        <StatCard
          label="Volume DP Disetujui (Simulasi)"
          value={formatRupiah(stats.approvedDpTotal)}
          hint={`Total selesai: ${formatRupiah(stats.completedOrderVolume)}`}
          icon={<Activity className="h-5 w-5" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          label="Komisi Transaksi Diperoleh (Bersih)"
          value={formatRupiah(stats.commissionEarnedNetTotal)}
          hint={
            stats.commissionRefundTotal < 0
              ? `Termasuk koreksi refund ${formatRupiah(stats.commissionRefundTotal)}`
              : "Dari pesanan berstatus Selesai"
          }
          icon={<Percent className="h-5 w-5" />}
        />
        <StatCard
          label="Komisi Transaksi Estimasi"
          value={formatRupiah(stats.commissionEstimatedTotal)}
          hint="Pesanan masih berjalan / revisi (belum final)"
          icon={<Percent className="h-5 w-5" />}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Antrean Verifikasi Pembayaran ({pendingPaymentsList.length})</CardTitle>
            <Link href="/dashboard/admin/pembayaran" className="text-xs font-semibold text-navy-800 hover:underline">
              Kelola &rarr;
            </Link>
          </CardHeader>
          <CardContent>
            {pendingPaymentsList.length === 0 ? (
              <p className="text-sm text-slate-500">Tidak ada bukti pembayaran simulasi yang menunggu verifikasi.</p>
            ) : (
              <div className="space-y-3">
                {pendingPaymentsList.slice(0, 5).map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50/40 p-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{p.orderCode}</p>
                      <p className="text-xs text-slate-600">
                        {p.senderName} • {formatRupiah(p.amount)} (SIMULASI)
                      </p>
                    </div>
                    <Link href="/dashboard/admin/pembayaran" className={buttonClasses({ size: "sm" })}>
                      Periksa
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Antrean Verifikasi Mahasiswa ({pendingStudentsList.length})</CardTitle>
            <Link href="/dashboard/admin/verifikasi" className="text-xs font-semibold text-navy-800 hover:underline">
              Kelola &rarr;
            </Link>
          </CardHeader>
          <CardContent>
            {pendingStudentsList.length === 0 ? (
              <p className="text-sm text-slate-500">Tidak ada pengajuan verifikasi mahasiswa saat ini.</p>
            ) : (
              <div className="space-y-3">
                {pendingStudentsList.slice(0, 5).map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{s.fullName}</p>
                      <p className="text-xs text-slate-600">
                        {s.major} • {s.university}
                        {s.province ? ` (${s.province})` : ""}
                      </p>
                    </div>
                    <Link href="/dashboard/admin/verifikasi" className={buttonClasses({ variant: "secondary", size: "sm" })}>
                      Tinjau
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Log Aktivitas Admin Terbaru</CardTitle>
          <Link href="/dashboard/admin/laporan" className="text-xs font-semibold text-navy-800 hover:underline">
            Lihat Semua Log &rarr;
          </Link>
        </CardHeader>
        <CardContent>
          {recentLogs.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada log aktivitas.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentLogs.map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                  <div>
                    <span className="font-semibold text-slate-900">{log.adminName}: </span>
                    <span className="text-slate-700">{log.details}</span>
                  </div>
                  <span className="text-slate-600">{formatDate(log.createdAt, true)}</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
