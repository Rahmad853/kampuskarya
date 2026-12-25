"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Wallet } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { TERMINAL_STATUSES } from "@/lib/order-status";
import { errorMessage, formatDate, formatRupiah, sum } from "@/lib/utils";
import { listOrdersForStudent } from "@/services/order.service";
import type { Order } from "@/types";
import { OrderStatusBadge } from "@/components/ui/Badge";
import { PageHeader, StatCard } from "@/components/ui/Card";
import { SimulationNotice } from "@/components/ui/Notices";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DataTable, type Column } from "@/components/ui/Table";

export default function StudentHistoryPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setOrders(await listOrdersForStudent(user));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const finished = orders.filter((o) => TERMINAL_STATUSES.includes(o.status));
  const completed = orders.filter((o) => o.status === "completed");

  const columns: Column<Order>[] = [
    {
      key: "code",
      header: "Kode",
      render: (o) => (
        <Link href={`/dashboard/mahasiswa/pesanan/${o.id}`} className="font-semibold text-navy-800 hover:underline">
          {o.code}
        </Link>
      ),
    },
    { key: "service", header: "Layanan", render: (o) => <span className="text-xs font-medium">{o.serviceTitle}</span> },
    { key: "umkm", header: "UMKM", render: (o) => <span className="text-xs">{o.umkmName}</span> },
    { key: "total", header: "Nilai Paket", render: (o) => <span className="text-xs font-bold">{formatRupiah(o.totalPrice)}</span> },
    { key: "status", header: "Status", render: (o) => <OrderStatusBadge status={o.status} /> },
    { key: "date", header: "Tanggal Selesai/Update", render: (o) => <span className="text-xs">{formatDate(o.completedAt ?? o.updatedAt)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Riwayat Pekerjaan & Pendapatan Tercatat"
        description="Ringkasan pesanan selesai, ditolak, atau dibatalkan serta total nilai tercatat (simulasi MVP)."
      />

      <SimulationNotice compact />

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard
              label="Total Pesanan Selesai"
              value={completed.length}
              icon={<CheckCircle2 className="h-5 w-5" />}
            />
            <StatCard
              label="Pendapatan Tercatat (Simulasi MVP)"
              value={formatRupiah(sum(completed.map((o) => o.totalPrice)))}
              hint="Akumulasi nilai paket pesanan berstatus Selesai"
              icon={<Wallet className="h-5 w-5" />}
            />
          </div>

          <DataTable columns={columns} rows={finished} empty="Belum ada riwayat pekerjaan selesai." />
        </>
      )}
    </div>
  );
}
