"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { errorMessage, formatDate, formatRupiah } from "@/lib/utils";
import { acceptOrder, listOrdersForStudent, rejectOrder } from "@/services/order.service";
import type { Order } from "@/types";
import { OrderStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/FormControls";
import { ConfirmModal } from "@/components/ui/Modal";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DataTable, type Column } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";

export default function StudentIncomingOrdersPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<"pending" | "all">("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [acceptTarget, setAcceptTarget] = useState<Order | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Order | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(false);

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

  const filtered = tab === "pending" ? orders.filter((o) => o.status === "pending_acceptance") : orders;

  const handleAccept = async () => {
    if (!user || !acceptTarget) return;
    setBusy(true);
    try {
      await acceptOrder(user, acceptTarget.id);
      toast.success(`Pesanan ${acceptTarget.code} diterima! UMKM diminta mengunggah bukti DP simulasi.`);
      setAcceptTarget(null);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (!user || !rejectTarget) return;
    setBusy(true);
    try {
      await rejectOrder(user, rejectTarget.id, rejectReason);
      toast.info(`Pesanan ${rejectTarget.code} ditolak.`);
      setRejectTarget(null);
      setRejectReason("");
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
          <Link href={`/dashboard/mahasiswa/pesanan/${o.id}`} className="font-semibold text-navy-800 hover:underline">
            {o.code}
          </Link>
          <p className="text-xs text-slate-600 line-clamp-1">{o.serviceTitle}</p>
        </div>
      ),
    },
    { key: "umkm", header: "UMKM", render: (o) => <span className="text-xs font-medium">{o.umkmName}</span> },
    {
      key: "price",
      header: "Paket & Nilai",
      render: (o) => (
        <div className="text-xs">
          <p className="font-bold text-slate-900">{formatRupiah(o.totalPrice)}</p>
          <p className="text-slate-500">{o.packageSnapshot.name}</p>
        </div>
      ),
    },
    { key: "deadline", header: "Tenggat", render: (o) => <span className="text-xs">{formatDate(o.deadline)}</span> },
    { key: "status", header: "Status", render: (o) => <OrderStatusBadge status={o.status} /> },
    {
      key: "action",
      header: "Aksi",
      className: "text-right",
      render: (o) => (
        <div className="flex justify-end gap-1.5">
          {o.status === "pending_acceptance" && (
            <>
              <Button size="sm" variant="success" onClick={() => setAcceptTarget(o)}>
                <Check className="h-3.5 w-3.5" />
                Terima
              </Button>
              <Button size="sm" variant="danger" onClick={() => setRejectTarget(o)}>
                <X className="h-3.5 w-3.5" />
                Tolak
              </Button>
            </>
          )}
          <Link href={`/dashboard/mahasiswa/pesanan/${o.id}`}>
            <Button size="sm" variant="secondary">
              Brief &amp; Detail
            </Button>
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pesanan Masuk"
        description="Periksa brief pesanan dari UMKM lalu terima atau tolak pesanan sebelum pengerjaan."
      />

      <div className="flex gap-2">
        <Button variant={tab === "pending" ? "primary" : "secondary"} size="sm" onClick={() => setTab("pending")}>
          Menunggu Konfirmasi ({orders.filter((o) => o.status === "pending_acceptance").length})
        </Button>
        <Button variant={tab === "all" ? "primary" : "secondary"} size="sm" onClick={() => setTab("all")}>
          Semua Pesanan ({orders.length})
        </Button>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <DataTable columns={columns} rows={filtered} empty="Tidak ada pesanan pada kategori ini." />
      )}

      <ConfirmModal
        open={Boolean(acceptTarget)}
        onClose={() => setAcceptTarget(null)}
        onConfirm={() => void handleAccept()}
        title="Terima Pesanan Ini?"
        message={`Setelah Anda menerima pesanan ${acceptTarget?.code ?? ""}, sistem akan meminta UMKM mengunggah bukti pembayaran DP simulasi sebelum Anda memulai pengerjaan.`}
        confirmLabel="Ya, Terima Pesanan"
        variant="success"
        loading={busy}
      />

      <ConfirmModal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        onConfirm={() => void handleReject()}
        title="Tolak Pesanan?"
        message="Berikan alasan jelas kepada UMKM mengapa pesanan tidak dapat dikerjakan."
        confirmLabel="Tolak Pesanan"
        variant="danger"
        loading={busy}
      >
        <Textarea
          label="Alasan Penolakan"
          placeholder="Contoh: Jadwal pengerjaan sedang penuh hingga minggu depan..."
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          rows={3}
          required
        />
      </ConfirmModal>
    </div>
  );
}
