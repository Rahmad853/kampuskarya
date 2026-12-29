"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Check, Upload, Wallet, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { resolveOrderCommission } from "@/lib/commission";
import { ORDER_PAYMENT_STATUS_LABEL } from "@/lib/constants";
import { IS_DEMO } from "@/lib/env";
import { errorMessage, formatDate, formatRupiah } from "@/lib/utils";
import { acceptOrder, getOrderDetail, rejectOrder, uploadDeliverable, type OrderFullDetail } from "@/services/order.service";
import type { Attachment } from "@/types";
import { CommissionStatusBadge, OrderStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { FileUpload } from "@/components/ui/FileUpload";
import { Textarea } from "@/components/ui/FormControls";
import { ConfirmModal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { OrderProgressStepper } from "@/components/ui/TransactionGuide";
import { useToast } from "@/components/ui/Toast";
import {
  OrderBriefCard,
  OrderDeliverablesCard,
  OrderHistoryCard,
  OrderPaymentsCard,
  OrderRevisionsCard,
} from "@/components/features/OrderDetailShared";

export default function StudentOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const toast = useToast();

  const [detail, setDetail] = useState<OrderFullDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [acceptModal, setAcceptModal] = useState(false);
  const [rejectModal, setRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(false);

  const [delFiles, setDelFiles] = useState<Attachment[]>([]);
  const [delNote, setDelNote] = useState("");
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    if (!user || !params?.id) return;
    setLoading(true);
    setError(null);
    try {
      setDetail(await getOrderDetail(user, params.id));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user, params?.id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingState message="Memuat detail pesanan..." />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!detail) {
    return (
      <EmptyState
        title="Pesanan tidak ditemukan"
        action={
          <Link href="/dashboard/mahasiswa/pesanan">
            <Button variant="secondary">Kembali ke Pesanan Masuk</Button>
          </Link>
        }
      />
    );
  }

  const { order } = detail;
  const comm = resolveOrderCommission(order);
  const canUpload = order.status === "in_progress" || order.status === "revision_requested";
  const openRevision = detail.revisions.find((r) => r.status === "open");

  const handleAccept = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await acceptOrder(user, order.id);
      setAcceptModal(false);
      toast.success("Pesanan diterima! Menunggu UMKM mengunggah bukti pembayaran DP.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await rejectOrder(user, order.id, rejectReason);
      setRejectModal(false);
      setRejectReason("");
      toast.info("Pesanan ditolak.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleUploadDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setUploading(true);
    try {
      await uploadDeliverable(user, order.id, { files: delFiles, note: delNote });
      setDelFiles([]);
      setDelNote("");
      toast.success("Hasil pekerjaan berhasil dikirim ke UMKM untuk ditinjau!");
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/dashboard/mahasiswa/pesanan"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Pesanan Masuk
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{order.code}</h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {order.serviceTitle} • Pemesan: <strong>{order.umkmName}</strong>
          </p>
        </div>

        {order.status === "pending_acceptance" && (
          <div className="flex gap-2">
            <Button variant="success" onClick={() => setAcceptModal(true)}>
              <Check className="h-4 w-4" />
              Terima Pesanan
            </Button>
            <Button variant="danger" onClick={() => setRejectModal(true)}>
              <X className="h-4 w-4" />
              Tolak
            </Button>
          </div>
        )}
      </div>

      {/* Panduan Progres & Langkah Transaksi Selanjutnya */}
      <OrderProgressStepper status={order.status} role="student" reviewed={order.reviewed} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-3.5">
          <p className="text-[11px] text-slate-500">Nilai Paket</p>
          <p className="mt-1 text-base font-bold text-slate-900">{formatRupiah(order.totalPrice)}</p>
          <p className="text-[11px] text-slate-500">{order.packageSnapshot.name}</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-slate-500">DP Awal</p>
          <p className="mt-1 text-base font-bold text-navy-800">{formatRupiah(order.dpAmount)}</p>
          <p className="text-[11px] text-slate-500">Status: {ORDER_PAYMENT_STATUS_LABEL[order.paymentStatus]}</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-slate-500">Revisi Terpakai</p>
          <p className="mt-1 text-base font-bold text-slate-900">
            {order.revisionsUsed} / {order.revisionLimit}
          </p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] text-slate-500">Tenggat</p>
          <p className="mt-1 text-base font-bold text-slate-900">{formatDate(order.deadline)}</p>
        </Card>
      </div>

      {/* Rincian Komisi Transaksi & Pendapatan Bersih Mahasiswa */}
      <Card className="border-slate-200">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Wallet className="h-4 w-4 text-navy-800" aria-hidden="true" />
              Rincian Pendapatan &amp; Komisi Transaksi
            </CardTitle>
            <CommissionStatusBadge status={comm.commissionStatus} refunded={comm.refunded} />
          </div>
          <CardDescription>
            {comm.commissionStatus === "earned"
              ? comm.refunded
                ? "Pesanan selesai ini memiliki catatan koreksi refund dari Admin."
                : "Pesanan selesai — komisi transaksi dan pendapatan bersih Anda telah tercatat."
              : comm.commissionStatus === "cancelled"
                ? "Pesanan dibatalkan atau ditolak — komisi transaksi bernilai Rp0."
                : "Status masih estimasi. Komisi hanya dipotong apabila pesanan selesai dan dikonfirmasi."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] text-slate-600">Harga Layanan (Dibayar UMKM)</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">{formatRupiah(comm.grossAmount)}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] text-slate-600">Komisi Transaksi ({comm.ruleSummary})</p>
              <p className="mt-0.5 text-sm font-bold text-navy-800">- {formatRupiah(comm.effectiveCommissionAmount)}</p>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
              <p className="text-[11px] text-emerald-900">
                {comm.commissionStatus === "earned" ? "Pendapatan Bersih Diperoleh" : "Perkiraan Pendapatan Bersih"}
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-emerald-800">{formatRupiah(comm.studentNetAmount)}</p>
            </div>
          </div>

          {detail.commissionAdjustments.length > 0 && (
            <div className="rounded-lg border border-red-200 bg-red-50/70 p-3 text-xs text-red-900">
              <p className="font-semibold">Catatan Koreksi Refund</p>
              {detail.commissionAdjustments.map((adj) => (
                <p key={adj.id} className="mt-1">
                  {formatDate(adj.createdAt, true)} — Koreksi komisi {formatRupiah(adj.commissionDelta)} • Alasan:{" "}
                  {adj.reason}
                </p>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {openRevision && (
        <Card className="border-amber-300 bg-amber-50/50">
          <CardHeader>
            <CardTitle className="text-sm">Catatan Revisi #{openRevision.revisionNumber} dari UMKM</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-800">{openRevision.note}</p>
          </CardContent>
        </Card>
      )}

      {canUpload && (
        <Card className="border-navy-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-navy-800" />
              Kirim Hasil Pekerjaan (Versi {order.deliverableCount + 1})
            </CardTitle>
            <CardDescription>
              Setelah diunggah, status pesanan otomatis berpindah ke &ldquo;Menunggu Review UMKM&rdquo;.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUploadDeliverable} className="space-y-4">
              <FileUpload
                label="File Hasil Pekerjaan"
                helper="Unggah JPG, PNG, WebP, PDF, atau ZIP hasil desain (maks. 4,5 MB/file, tersimpan privat)"
                purpose="order_deliverable"
                orderId={order.id}
                multiple
                value={delFiles}
                onChange={setDelFiles}
              />
              <Textarea
                label="Catatan Pengiriman"
                placeholder="Jelaskan ringkasan hasil yang dikirim atau perbaikan yang dilakukan..."
                value={delNote}
                onChange={(e) => setDelNote(e.target.value)}
                rows={3}
                required
              />
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" loading={uploading}>
                  <Upload className="h-4 w-4" />
                  Kirim Hasil untuk Review UMKM
                </Button>
                {IS_DEMO && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setDelFiles([
                        { name: "contoh-hasil-desain.jpg", url: "/demo/svc-poster-kopi.jpg", contentType: "image/jpeg" },
                      ])
                    }
                  >
                    Pakai File Contoh (DEMO)
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <OrderBriefCard detail={detail} />
          <OrderDeliverablesCard detail={detail} />
          <OrderRevisionsCard detail={detail} />
        </div>
        <div className="space-y-6 lg:col-span-5">
          <OrderPaymentsCard detail={detail} />
          <OrderHistoryCard detail={detail} />
        </div>
      </div>

      <ConfirmModal
        open={acceptModal}
        onClose={() => setAcceptModal(false)}
        onConfirm={() => void handleAccept()}
        title="Terima Pesanan?"
        message="Setelah diterima, UMKM akan diminta mengunggah bukti pembayaran DP dan diverifikasi Admin sebelum Anda mulai bekerja."
        confirmLabel="Ya, Terima"
        variant="success"
        loading={busy}
      />

      <ConfirmModal
        open={rejectModal}
        onClose={() => setRejectModal(false)}
        onConfirm={() => void handleReject()}
        title="Tolak Pesanan?"
        message="Tuliskan alasan penolakan yang sopan dan jelas untuk UMKM."
        confirmLabel="Tolak Pesanan"
        variant="danger"
        loading={busy}
      >
        <Textarea
          label="Alasan Penolakan"
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          rows={3}
          required
        />
      </ConfirmModal>
    </div>
  );
}
