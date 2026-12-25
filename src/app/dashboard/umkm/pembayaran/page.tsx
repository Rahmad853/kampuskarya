"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { PAYMENT_METHOD_LABEL } from "@/lib/constants";
import { errorMessage, formatDate, formatRupiah } from "@/lib/utils";
import { listOrdersForUmkm, listPaymentsForUmkm } from "@/services/order.service";
import type { Order, PaymentSimulation } from "@/types";
import { Badge, PaymentStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, PageHeader } from "@/components/ui/Card";
import { SimulationNotice } from "@/components/ui/Notices";
import { PrivateFileLink } from "@/components/ui/PrivateFileView";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DataTable, type Column } from "@/components/ui/Table";

export default function UmkmPaymentSimulationPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<PaymentSimulation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [ords, pays] = await Promise.all([listOrdersForUmkm(user), listPaymentsForUmkm(user)]);
      setOrders(ords);
      setPayments(pays);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const waitingOrders = orders.filter((o) => o.status === "waiting_dp_proof");

  const columns: Column<PaymentSimulation>[] = [
    {
      key: "order",
      header: "Kode Pesanan",
      render: (p) => (
        <Link href={`/dashboard/umkm/pesanan/${p.orderId}`} className="font-semibold text-navy-800 hover:underline">
          {p.orderCode}
        </Link>
      ),
    },
    {
      key: "amount",
      header: "Nominal DP (Simulasi)",
      render: (p) => (
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-900">{formatRupiah(p.amount)}</span>
          <Badge tone="warning">SIMULASI</Badge>
        </div>
      ),
    },
    {
      key: "method",
      header: "Metode & Pengirim",
      render: (p) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{PAYMENT_METHOD_LABEL[p.method]}</p>
          <p className="text-slate-500">{p.senderName}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status Verifikasi",
      render: (p) => (
        <div>
          <PaymentStatusBadge status={p.status} />
          {p.reviewNote && <p className="mt-1 text-[11px] text-slate-500">{p.reviewNote}</p>}
        </div>
      ),
    },
    {
      key: "date",
      header: "Waktu Unggah",
      render: (p) => <span className="text-xs">{formatDate(p.createdAt, true)}</span>,
    },
    {
      key: "proof",
      header: "Bukti",
      className: "text-right",
      render: (p) => (
        <PrivateFileLink
          url={p.proof.url}
          fileName={p.proof.name}
          orderId={p.orderId}
          className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Lihat
        </PrivateFileLink>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pembayaran DP (Simulasi)"
        description="Unggah bukti pembayaran DP simulasi untuk pesanan yang telah diterima mahasiswa."
      />

      <SimulationNotice />

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Menunggu Unggahan Bukti DP Simulasi ({waitingOrders.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {waitingOrders.length === 0 ? (
                <p className="text-sm text-slate-500">Tidak ada pesanan yang menunggu unggahan bukti DP saat ini.</p>
              ) : (
                <div className="space-y-3">
                  {waitingOrders.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50/40 p-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {o.code} — {o.serviceTitle}
                        </p>
                        <p className="text-xs text-slate-600">
                          Mahasiswa: {o.studentName} • DP Simulasi ({o.dpPercent}%):{" "}
                          <strong className="text-navy-800">{formatRupiah(o.dpAmount)}</strong>
                        </p>
                      </div>
                      <Link href={`/dashboard/umkm/pesanan/${o.id}`}>
                        <Button size="sm">Unggah Bukti DP Simulasi</Button>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div>
            <h2 className="mb-3 text-base font-bold text-slate-900">Riwayat Pengajuan Pembayaran Simulasi</h2>
            <DataTable columns={columns} rows={payments} empty="Belum ada riwayat pembayaran simulasi." />
          </div>
        </>
      )}
    </div>
  );
}
