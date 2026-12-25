"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, Receipt } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ORDER_STATUS_META } from "@/lib/order-status";
import { downloadText, errorMessage, formatDate, formatRupiah, sum, toCSV } from "@/lib/utils";
import { listOrdersForUmkm } from "@/services/order.service";
import type { Order } from "@/types";
import { OrderStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader, StatCard } from "@/components/ui/Card";
import { SimulationNotice } from "@/components/ui/Notices";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DataTable, type Column } from "@/components/ui/Table";

export default function UmkmTransactionsPage() {
  const { user } = useAuth();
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

  const handleExport = () => {
    const csv = toCSV(
      orders.map((o) => ({
        Kode: o.code,
        Tanggal: formatDate(o.createdAt),
        Layanan: o.serviceTitle,
        Mahasiswa: o.studentName,
        Paket: o.packageSnapshot.name,
        Total_Simulasi_IDR: o.totalPrice,
        DP_Simulasi_IDR: o.dpAmount,
        Status_Pembayaran: o.paymentStatus,
        Status_Pesanan: ORDER_STATUS_META[o.status].label,
      })),
    );
    downloadText("riwayat-transaksi-simulasi-umkm.csv", csv);
  };

  const approvedOrders = orders.filter((o) => o.paymentStatus === "approved");
  const completedOrders = orders.filter((o) => o.status === "completed");

  const columns: Column<Order>[] = [
    {
      key: "code",
      header: "Kode",
      render: (o) => (
        <Link href={`/dashboard/umkm/pesanan/${o.id}`} className="font-semibold text-navy-800 hover:underline">
          {o.code}
        </Link>
      ),
    },
    { key: "date", header: "Tanggal", render: (o) => <span className="text-xs">{formatDate(o.createdAt)}</span> },
    { key: "service", header: "Layanan", render: (o) => <span className="text-xs font-medium">{o.serviceTitle}</span> },
    { key: "dp", header: "DP Simulasi", render: (o) => <span className="text-xs font-semibold">{formatRupiah(o.dpAmount)}</span> },
    { key: "total", header: "Total Paket", render: (o) => <span className="text-xs font-bold">{formatRupiah(o.totalPrice)}</span> },
    { key: "status", header: "Status", render: (o) => <OrderStatusBadge status={o.status} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Riwayat Transaksi (Simulasi)"
        description="Catatan seluruh nilai pesanan dan DP simulasi yang tercatat pada akun UMKM Anda."
        actions={
          <Button variant="secondary" size="sm" onClick={handleExport} disabled={orders.length === 0}>
            <Download className="h-4 w-4" />
            Ekspor CSV
          </Button>
        }
      />

      <SimulationNotice compact />

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Total Pesanan Tercatat"
              value={orders.length}
              icon={<Receipt className="h-5 w-5" />}
            />
            <StatCard
              label="Total DP Simulasi Disetujui"
              value={formatRupiah(sum(approvedOrders.map((o) => o.dpAmount)))}
              hint="Bukan uang sungguhan"
            />
            <StatCard
              label="Nilai Pesanan Selesai (Simulasi)"
              value={formatRupiah(sum(completedOrders.map((o) => o.totalPrice)))}
              hint={`${completedOrders.length} pesanan selesai`}
            />
          </div>

          <DataTable columns={columns} rows={orders} empty="Belum ada catatan transaksi simulasi." />
        </>
      )}
    </div>
  );
}
