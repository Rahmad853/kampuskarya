"use client";

import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { PAYMENT_METHOD_LABEL } from "@/lib/constants";
import { downloadText, errorMessage, formatDate, formatRupiah, sum, toCSV } from "@/lib/utils";
import { listAdminLogs } from "@/services/admin.service";
import { listAllPayments } from "@/services/order.service";
import type { AdminLog, PaymentSimulation } from "@/types";
import { Badge, PaymentStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader, StatCard } from "@/components/ui/Card";
import { SimulationNotice } from "@/components/ui/Notices";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DataTable, type Column } from "@/components/ui/Table";

export default function AdminReportsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState<"transactions" | "logs">("transactions");
  const [payments, setPayments] = useState<PaymentSimulation[]>([]);
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [pays, lgs] = await Promise.all([listAllPayments(user), listAdminLogs(user)]);
      setPayments(pays);
      setLogs(lgs);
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
      payments.map((p) => ({
        Kode_Pesanan: p.orderCode,
        Pengirim: p.senderName,
        Metode: PAYMENT_METHOD_LABEL[p.method],
        DP_Simulasi_IDR: p.amount,
        Total_Paket_IDR: p.totalPrice,
        Status: p.status,
        Diverifikasi_Oleh: p.reviewedByName ?? "-",
        Waktu_Verifikasi: p.reviewedAt ? formatDate(p.reviewedAt, true) : "-",
        Catatan: p.reviewNote ?? "",
      })),
    );
    downloadText("laporan-transaksi-simulasi-kampuskarya.csv", csv);
  };

  const approved = payments.filter((p) => p.status === "approved");
  const pending = payments.filter((p) => p.status === "pending");

  const payCols: Column<PaymentSimulation>[] = [
    { key: "code", header: "Kode Pesanan", render: (p) => <span className="font-semibold">{p.orderCode}</span> },
    { key: "sender", header: "Pengirim", render: (p) => <span className="text-xs">{p.senderName}</span> },
    { key: "amount", header: "DP Simulasi", render: (p) => <span className="text-xs font-bold">{formatRupiah(p.amount)}</span> },
    { key: "status", header: "Status", render: (p) => <PaymentStatusBadge status={p.status} /> },
    { key: "by", header: "Pemeriksa", render: (p) => <span className="text-xs">{p.reviewedByName ?? "-"}</span> },
    { key: "date", header: "Waktu", render: (p) => <span className="text-xs">{formatDate(p.createdAt, true)}</span> },
  ];

  const logCols: Column<AdminLog>[] = [
    { key: "date", header: "Waktu", render: (l) => <span className="text-xs">{formatDate(l.createdAt, true)}</span> },
    { key: "admin", header: "Admin", render: (l) => <span className="text-xs font-semibold">{l.adminName}</span> },
    { key: "action", header: "Aksi", render: (l) => <Badge tone="navy">{l.action}</Badge> },
    { key: "details", header: "Rincian", render: (l) => <span className="text-xs text-slate-700">{l.details}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Transaksi Simulasi & Log Admin"
        description="Rekap data pembayaran simulasi MVP dan jejak audit seluruh tindakan administrator."
        actions={
          <Button variant="secondary" size="sm" onClick={handleExport} disabled={payments.length === 0}>
            <Download className="h-4 w-4" />
            Ekspor CSV Transaksi
          </Button>
        }
      />

      <SimulationNotice compact />

      <div className="flex gap-2">
        <Button variant={tab === "transactions" ? "primary" : "secondary"} size="sm" onClick={() => setTab("transactions")}>
          Laporan Transaksi Simulasi ({payments.length})
        </Button>
        <Button variant={tab === "logs" ? "primary" : "secondary"} size="sm" onClick={() => setTab("logs")}>
          Log Aktivitas Admin ({logs.length})
        </Button>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : tab === "transactions" ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard label="Total Pengajuan DP Simulasi" value={payments.length} />
            <StatCard
              label="Total DP Disetujui (Simulasi)"
              value={formatRupiah(sum(approved.map((p) => p.amount)))}
              hint={`${approved.length} transaksi disetujui`}
            />
            <StatCard label="Menunggu Verifikasi" value={pending.length} />
          </div>
          <DataTable columns={payCols} rows={payments} empty="Belum ada data transaksi simulasi." />
        </>
      ) : (
        <DataTable columns={logCols} rows={logs} empty="Belum ada log aktivitas admin." />
      )}
    </div>
  );
}
