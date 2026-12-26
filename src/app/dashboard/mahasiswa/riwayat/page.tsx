"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Percent, Wallet } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveOrderCommission } from "@/lib/commission";
import { errorMessage, formatDate, formatRupiah, sum } from "@/lib/utils";
import { listOrdersForStudent } from "@/services/order.service";
import type { Order } from "@/types";
import { CommissionStatusBadge, OrderStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader, StatCard } from "@/components/ui/Card";
import { SimulationNotice } from "@/components/ui/Notices";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DataTable, type Column } from "@/components/ui/Table";

type FilterTab = "all" | "earned" | "estimated" | "cancelled";

export default function StudentHistoryPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<FilterTab>("all");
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

  const enriched = useMemo(
    () => orders.map((order) => ({ order, comm: resolveOrderCommission(order) })),
    [orders],
  );

  const earnedItems = enriched.filter((x) => x.comm.commissionStatus === "earned");
  const estimatedItems = enriched.filter((x) => x.comm.commissionStatus === "estimated");
  const cancelledItems = enriched.filter((x) => x.comm.commissionStatus === "cancelled");

  const filteredOrders = useMemo(() => {
    if (tab === "earned") return earnedItems.map((x) => x.order);
    if (tab === "estimated") return estimatedItems.map((x) => x.order);
    if (tab === "cancelled") return cancelledItems.map((x) => x.order);
    return orders;
  }, [tab, orders, earnedItems, estimatedItems, cancelledItems]);

  const earnedNetTotal = sum(earnedItems.map((x) => x.comm.studentNetAmount));
  const earnedCommissionTotal = sum(earnedItems.map((x) => x.comm.effectiveCommissionAmount));
  const estimatedNetTotal = sum(estimatedItems.map((x) => x.comm.studentNetAmount));
  const estimatedCommissionTotal = sum(estimatedItems.map((x) => x.comm.baseCommissionAmount));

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
    {
      key: "gross",
      header: "Harga Layanan",
      render: (o) => <span className="text-xs font-semibold text-slate-800">{formatRupiah(o.totalPrice)}</span>,
    },
    {
      key: "commission",
      header: "Komisi",
      render: (o) => {
        const comm = resolveOrderCommission(o);
        return (
          <div className="text-xs">
            <p className="font-semibold text-navy-800">{formatRupiah(comm.effectiveCommissionAmount)}</p>
            <p className="text-[11px] text-slate-500">{comm.ruleSummary}</p>
          </div>
        );
      },
    },
    {
      key: "net",
      header: "Pendapatan Bersih",
      render: (o) => {
        const comm = resolveOrderCommission(o);
        return (
          <span
            className={`text-xs font-bold ${
              comm.commissionStatus === "earned" && !comm.refunded
                ? "text-emerald-800"
                : comm.commissionStatus === "estimated"
                  ? "text-slate-900"
                  : "text-slate-500"
            }`}
          >
            {formatRupiah(comm.studentNetAmount)}
          </span>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (o) => {
        const comm = resolveOrderCommission(o);
        return (
          <div className="flex flex-col items-start gap-1">
            <OrderStatusBadge status={o.status} />
            <CommissionStatusBadge status={comm.commissionStatus} refunded={comm.refunded} />
          </div>
        );
      },
    },
    {
      key: "date",
      header: "Tanggal",
      render: (o) => <span className="text-xs">{formatDate(o.completedAt ?? o.updatedAt)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Riwayat Pekerjaan & Pendapatan Bersih"
        description="Pemisahan transparan antara pendapatan bersih yang sudah diperoleh (pesanan selesai) dan pendapatan estimasi (pesanan berjalan)."
      />

      <SimulationNotice compact />

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Pendapatan Bersih Diperoleh"
              value={formatRupiah(earnedNetTotal)}
              hint={`${earnedItems.length} pesanan selesai`}
              icon={<Wallet className="h-5 w-5" />}
            />
            <StatCard
              label="Pendapatan Estimasi"
              value={formatRupiah(estimatedNetTotal)}
              hint={`${estimatedItems.length} pesanan berjalan/revisi`}
              icon={<Clock className="h-5 w-5" />}
            />
            <StatCard
              label="Komisi Diperoleh (Tercatat)"
              value={formatRupiah(earnedCommissionTotal)}
              hint={`Estimasi berjalan: ${formatRupiah(estimatedCommissionTotal)}`}
              icon={<Percent className="h-5 w-5" />}
            />
            <StatCard
              label="Pesanan Selesai / Batal"
              value={`${earnedItems.length} / ${cancelledItems.length}`}
              hint="Komisi pesanan batal/ditolak = Rp0"
              icon={<CheckCircle2 className="h-5 w-5" />}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "all", label: `Semua (${orders.length})` },
                { key: "earned", label: `Diperoleh (${earnedItems.length})` },
                { key: "estimated", label: `Estimasi (${estimatedItems.length})` },
                { key: "cancelled", label: `Batal / Ditolak (${cancelledItems.length})` },
              ] as Array<{ key: FilterTab; label: string }>
            ).map((item) => (
              <Button
                key={item.key}
                size="sm"
                variant={tab === item.key ? "primary" : "secondary"}
                onClick={() => setTab(item.key)}
              >
                {item.label}
              </Button>
            ))}
          </div>

          <DataTable columns={columns} rows={filteredOrders} empty="Belum ada riwayat pekerjaan pada kategori ini." />
        </>
      )}
    </div>
  );
}
