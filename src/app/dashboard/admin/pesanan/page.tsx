"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, Search, XCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ALL_ORDER_STATUSES, isTerminal, ORDER_STATUS_META } from "@/lib/order-status";
import { errorMessage, formatDate, formatRupiah } from "@/lib/utils";
import { cancelOrder, getOrderDetail, listAllOrders, type OrderFullDetail } from "@/services/order.service";
import type { Order, OrderStatus } from "@/types";
import { OrderStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { ConfirmModal, Modal } from "@/components/ui/Modal";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DataTable, type Column } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";
import {
  OrderBriefCard,
  OrderDeliverablesCard,
  OrderHistoryCard,
  OrderPaymentsCard,
  OrderRevisionsCard,
} from "@/components/features/OrderDetailShared";

export default function AdminOrdersPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [inspecting, setInspecting] = useState<OrderFullDetail | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setOrders(await listAllOrders(user));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(
    () =>
      orders.filter((o) => {
        if (statusFilter !== "all" && o.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return (
            o.code.toLowerCase().includes(q) ||
            o.serviceTitle.toLowerCase().includes(q) ||
            o.umkmName.toLowerCase().includes(q) ||
            o.studentName.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [orders, statusFilter, search],
  );

  const openInspect = async (orderId: string) => {
    if (!user) return;
    try {
      setInspecting(await getOrderDetail(user, orderId));
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleAdminCancel = async () => {
    if (!user || !cancelTarget) return;
    setBusy(true);
    try {
      await cancelOrder(user, cancelTarget.id, cancelReason);
      toast.info(`Pesanan ${cancelTarget.code} dibatalkan oleh Admin.`);
      setCancelTarget(null);
      setCancelReason("");
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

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
    {
      key: "total",
      header: "Nilai & DP",
      render: (o) => (
        <div className="text-xs">
          <p className="font-bold">{formatRupiah(o.totalPrice)}</p>
          <p className="text-slate-500">DP {formatRupiah(o.dpAmount)}</p>
        </div>
      ),
    },
    { key: "status", header: "Status", render: (o) => <OrderStatusBadge status={o.status} /> },
    { key: "deadline", header: "Tenggat", render: (o) => <span className="text-xs">{formatDate(o.deadline)}</span> },
    {
      key: "action",
      header: "Aksi",
      className: "text-right",
      render: (o) => (
        <div className="flex justify-end gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => void openInspect(o.id)}>
            <Eye className="h-3.5 w-3.5" />
            Periksa
          </Button>
          {!isTerminal(o.status) && (
            <Button
              variant="danger"
              size="sm"
              aria-label={`Batalkan pesanan ${o.code}`}
              title={`Batalkan pesanan ${o.code}`}
              onClick={() => setCancelTarget(o)}
            >
              <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Manajemen Pesanan" description="Inspeksi seluruh pesanan, brief, pembayaran simulasi, dan riwayat status." />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <Input
            aria-label="Cari pesanan"
            placeholder="Cari kode pesanan, UMKM, mahasiswa, layanan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select aria-label="Filter status pesanan" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">Semua Status</option>
          {ALL_ORDER_STATUSES.map((st: OrderStatus) => (
            <option key={st} value={st}>
              {ORDER_STATUS_META[st].label}
            </option>
          ))}
        </Select>
      </div>

      {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={() => void load()} /> : <DataTable columns={columns} rows={filtered} />}

      <Modal
        open={Boolean(inspecting)}
        onClose={() => setInspecting(null)}
        title={inspecting ? `Inspeksi Pesanan ${inspecting.order.code}` : ""}
        description={inspecting ? `${inspecting.order.umkmName} → ${inspecting.order.studentName}` : ""}
        size="xl"
      >
        {inspecting && (
          <div className="space-y-4">
            <OrderBriefCard detail={inspecting} />
            <OrderPaymentsCard detail={inspecting} />
            <OrderDeliverablesCard detail={inspecting} />
            <OrderRevisionsCard detail={inspecting} />
            <OrderHistoryCard detail={inspecting} />
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => void handleAdminCancel()}
        title="Batalkan Pesanan (Admin)?"
        message={`Pesanan ${cancelTarget?.code ?? ""} akan dibatalkan dan dicatat pada log admin.`}
        confirmLabel="Batalkan Pesanan"
        variant="danger"
        loading={busy}
      >
        <Textarea
          label="Catatan Pembatalan Admin"
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          rows={3}
          required
        />
      </ConfirmModal>
    </div>
  );
}
