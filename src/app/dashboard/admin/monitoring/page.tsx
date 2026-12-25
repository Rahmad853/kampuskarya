"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ACTIVE_WORK_STATUSES } from "@/lib/order-status";
import { daysBetween, errorMessage, formatDate, nowISO } from "@/lib/utils";
import { listAllOrders } from "@/services/order.service";
import type { Order } from "@/types";
import { Badge, OrderStatusBadge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/Card";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DataTable, type Column } from "@/components/ui/Table";

export default function AdminMonitoringPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const all = await listAllOrders(user);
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

  const columns: Column<Order>[] = [
    {
      key: "code",
      header: "Pesanan",
      render: (o) => (
        <div>
          <p className="font-semibold text-slate-900">{o.code}</p>
          <p className="text-xs text-slate-500 line-clamp-1">{o.serviceTitle}</p>
        </div>
      ),
    },
    { key: "umkm", header: "UMKM", render: (o) => <span className="text-xs">{o.umkmName}</span> },
    { key: "student", header: "Mahasiswa", render: (o) => <span className="text-xs">{o.studentName}</span> },
    { key: "status", header: "Tahap", render: (o) => <OrderStatusBadge status={o.status} /> },
    {
      key: "rev",
      header: "Revisi",
      render: (o) => (
        <span className="text-xs font-medium">
          {o.revisionsUsed} / {o.revisionLimit}
        </span>
      ),
    },
    {
      key: "deadline",
      header: "Tenggat & Sisa Waktu",
      render: (o) => {
        const left = daysBetween(nowISO(), o.deadline);
        return (
          <div className="flex items-center gap-2 text-xs">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <span>{formatDate(o.deadline)}</span>
            <Badge tone={left < 0 ? "danger" : left <= 1 ? "warning" : "neutral"}>
              {left < 0 ? `Terlambat ${Math.abs(left)}h` : `${left}h lagi`}
            </Badge>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monitoring Pekerjaan Berlangsung"
        description="Pantau pesanan aktif yang sedang dikerjakan, menunggu review UMKM, atau dalam tahap revisi."
      />
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <DataTable columns={columns} rows={orders} empty="Tidak ada pekerjaan yang sedang berlangsung saat ini." />
      )}
    </div>
  );
}
