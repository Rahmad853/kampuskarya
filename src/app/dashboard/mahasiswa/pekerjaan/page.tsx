"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Upload } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ACTIVE_WORK_STATUSES } from "@/lib/order-status";
import { daysBetween, errorMessage, formatDate, nowISO } from "@/lib/utils";
import { listOrdersForStudent } from "@/services/order.service";
import type { Order } from "@/types";
import { OrderStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, PageHeader } from "@/components/ui/Card";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";

export default function StudentActiveWorkPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const all = await listOrdersForStudent(user);
      setOrders(all.filter((o) => ACTIVE_WORK_STATUSES.includes(o.status)));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pekerjaan Berlangsung"
        description="Daftar pesanan aktif yang sedang dikerjakan, menunggu review UMKM, atau perlu revisi."
      />

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="Tidak ada pekerjaan berlangsung"
          description="Pesanan yang DP simulasinya telah disetujui Admin akan muncul di sini."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {orders.map((o) => {
            const left = daysBetween(nowISO(), o.deadline);
            const canUpload = o.status === "in_progress" || o.status === "revision_requested";
            return (
              <Card key={o.id}>
                <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/dashboard/mahasiswa/pesanan/${o.id}`}
                        className="text-sm font-bold text-navy-800 hover:underline"
                      >
                        {o.code}
                      </Link>
                      <OrderStatusBadge status={o.status} />
                    </div>
                    <p className="text-base font-bold text-slate-900">{o.serviceTitle}</p>
                    <p className="text-xs text-slate-600">
                      UMKM: {o.umkmName} • Paket: {o.packageSnapshot.name} • Revisi: {o.revisionsUsed}/{o.revisionLimit}
                    </p>
                    <p className={`inline-flex items-center gap-1 text-xs font-medium ${left < 0 ? "text-red-700" : "text-slate-600"}`}>
                      <Clock className="h-3.5 w-3.5" />
                      Tenggat {formatDate(o.deadline)} ({left < 0 ? `terlambat ${Math.abs(left)} hari` : `${left} hari lagi`})
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {canUpload && (
                      <Link href={`/dashboard/mahasiswa/upload?orderId=${o.id}`}>
                        <Button size="sm">
                          <Upload className="h-4 w-4" />
                          Upload Hasil
                        </Button>
                      </Link>
                    )}
                    <Link href={`/dashboard/mahasiswa/pesanan/${o.id}`}>
                      <Button variant="secondary" size="sm">
                        Lihat Brief &amp; Detail
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
