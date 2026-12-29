"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, CreditCard, RefreshCw, Star, XCircle } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ORDER_PAYMENT_STATUS_LABEL, PAYMENT_METHOD_LABEL, SIMULATED_PAYMENT_ACCOUNTS } from "@/lib/constants";
import { IS_DEMO } from "@/lib/env";
import { ORDER_STATUS_META } from "@/lib/order-status";
import { errorMessage, formatDate, formatRupiah } from "@/lib/utils";
import {
  cancelOrder,
  completeOrder,
  getOrderDetail,
  requestRevision,
  submitPaymentProof,
  submitReview,
  type OrderFullDetail,
} from "@/services/order.service";
import type { Attachment, PaymentMethod } from "@/types";
import { Badge, OrderStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { FileUpload } from "@/components/ui/FileUpload";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { ConfirmModal, Modal } from "@/components/ui/Modal";
import { SimulationNotice } from "@/components/ui/Notices";
import { OrderProgressStepper } from "@/components/ui/TransactionGuide";
import { StarRatingDisplay, StarRatingInput } from "@/components/ui/StarRating";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";
import {
  OrderBriefCard,
  OrderDeliverablesCard,
  OrderHistoryCard,
  OrderPaymentsCard,
  OrderRevisionsCard,
} from "@/components/features/OrderDetailShared";

export default function UmkmOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const { user, umkmProfile } = useAuth();
  const toast = useToast();

  const [detail, setDetail] = useState<OrderFullDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Payment Simulation form
  const [payMethod, setPayMethod] = useState<PaymentMethod>("simulasi_transfer_bank");
  const [senderName, setSenderName] = useState("");
  const [proofFiles, setProofFiles] = useState<Attachment[]>([]);
  const [submittingPay, setSubmittingPay] = useState(false);

  // Revision modal
  const [revModal, setRevModal] = useState(false);
  const [revNote, setRevNote] = useState("");
  const [revFiles, setRevFiles] = useState<Attachment[]>([]);
  const [submittingRev, setSubmittingRev] = useState(false);

  // Complete modal
  const [completeModal, setCompleteModal] = useState(false);
  const [completing, setCompleting] = useState(false);

  // Cancel modal
  const [cancelModal, setCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  // Review form
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const load = useCallback(async () => {
    if (!user || !params?.id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getOrderDetail(user, params.id);
      setDetail(res);
      setSenderName((prev) => prev || umkmProfile?.ownerName || user.displayName);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user, params?.id, umkmProfile?.ownerName]);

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
          <Link href="/dashboard/umkm/pesanan">
            <Button variant="secondary">Kembali ke Daftar Pesanan</Button>
          </Link>
        }
      />
    );
  }

  const { order } = detail;
  const canCancel = ["pending_acceptance", "accepted", "waiting_dp_proof"].includes(order.status);
  const remainingRevisions = Math.max(0, order.revisionLimit - order.revisionsUsed);

  const handleUploadPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!proofFiles[0]) {
      toast.error("Unggah bukti pembayaran DP terlebih dahulu.");
      return;
    }
    setSubmittingPay(true);
    try {
      await submitPaymentProof(user, order.id, {
        method: payMethod,
        senderName,
        proof: proofFiles[0],
      });
      setProofFiles([]);
      toast.success("Bukti pembayaran DP berhasil dikirim! Menunggu verifikasi Admin.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmittingPay(false);
    }
  };

  const handleRequestRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmittingRev(true);
    try {
      await requestRevision(user, order.id, { note: revNote, attachments: revFiles });
      setRevModal(false);
      setRevNote("");
      setRevFiles([]);
      toast.success("Permintaan revisi berhasil dikirim ke mahasiswa.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmittingRev(false);
    }
  };

  const handleComplete = async () => {
    if (!user) return;
    setCompleting(true);
    try {
      await completeOrder(user, order.id);
      setCompleteModal(false);
      toast.success("Pesanan dikonfirmasi selesai! Anda sekarang dapat memberikan ulasan.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setCompleting(false);
    }
  };

  const handleCancel = async () => {
    if (!user) return;
    setCancelling(true);
    try {
      await cancelOrder(user, order.id, cancelReason);
      setCancelModal(false);
      setCancelReason("");
      toast.info("Pesanan berhasil dibatalkan.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmittingReview(true);
    try {
      await submitReview(user, order.id, { rating, comment });
      toast.success("Terima kasih! Ulasan Anda telah dipublikasikan.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/dashboard/umkm/pesanan"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Pesanan Saya
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">{order.code}</h1>
            <OrderStatusBadge status={order.status} />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {order.serviceTitle} • Penyedia: <strong>{order.studentName}</strong>
          </p>
        </div>

        {canCancel && (
          <Button variant="danger" size="sm" onClick={() => setCancelModal(true)}>
            <XCircle className="h-4 w-4" />
            Batalkan Pesanan
          </Button>
        )}
      </div>

      {/* Panduan Progres & Langkah Transaksi Selanjutnya */}
      <OrderProgressStepper status={order.status} role="umkm" reviewed={order.reviewed} />

      {/* Ringkasan Metrik Pesanan */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-3.5">
          <p className="text-[11px] font-medium text-slate-500">Total Paket</p>
          <p className="mt-1 text-base font-bold text-slate-900">{formatRupiah(order.totalPrice)}</p>
          <p className="text-[11px] text-slate-500">{order.packageSnapshot.name}</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] font-medium text-slate-500">DP Awal ({order.dpPercent}%)</p>
          <p className="mt-1 text-base font-bold text-navy-800">{formatRupiah(order.dpAmount)}</p>
          <p className="text-[11px] text-slate-500">Status: {ORDER_PAYMENT_STATUS_LABEL[order.paymentStatus]}</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] font-medium text-slate-500">Kuota Revisi</p>
          <p className="mt-1 text-base font-bold text-slate-900">
            {order.revisionsUsed} / {order.revisionLimit}
          </p>
          <p className="text-[11px] text-slate-500">Sisa {remainingRevisions} kali</p>
        </Card>
        <Card className="p-3.5">
          <p className="text-[11px] font-medium text-slate-500">Tenggat</p>
          <p className="mt-1 text-base font-bold text-slate-900">{formatDate(order.deadline)}</p>
          <p className="text-[11px] text-slate-500">{ORDER_STATUS_META[order.status].label}</p>
        </Card>
      </div>

      {/* Aksi Kontekstual: Unggah Bukti DP Simulasi */}
      {order.status === "waiting_dp_proof" && (
        <Card className="border-navy-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-navy-800" />
              Unggah Bukti Pembayaran DP
            </CardTitle>
            <CardDescription>
              Nominal DP sesuai paket: <strong>{formatRupiah(order.dpAmount)}</strong> ({order.dpPercent}% dari{" "}
              {formatRupiah(order.totalPrice)}).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <SimulationNotice />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {SIMULATED_PAYMENT_ACCOUNTS.map((acc) => (
                <div key={acc.method} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                  <p className="font-bold text-slate-900">{acc.provider}</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-navy-800">{acc.number}</p>
                  <p className="text-slate-600">a.n. {acc.holder}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleUploadPayment} className="space-y-4 border-t border-slate-100 pt-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  label="Metode Pembayaran"
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                >
                  {Object.entries(PAYMENT_METHOD_LABEL).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Nama Pengirim"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  required
                />
              </div>

              <FileUpload
                label="Unggah Bukti Pembayaran"
                helper="Unggah foto struk atau tangkapan layar transfer JPG, PNG, WebP, atau PDF (maks. 4,5 MB, tersimpan privat)"
                purpose="order_payment_proof"
                orderId={order.id}
                value={proofFiles}
                onChange={setProofFiles}
              />

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" loading={submittingPay}>
                  Kirim Bukti Pembayaran
                </Button>
                {IS_DEMO && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setProofFiles([
                        {
                          name: "contoh-bukti-dp-simulasi.svg",
                          url: "/demo/bukti-dp-simulasi.svg",
                          contentType: "image/svg+xml",
                        },
                      ])
                    }
                  >
                    Pakai Contoh Bukti (DEMO)
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Aksi Kontekstual: Review Hasil Pekerjaan */}
      {order.status === "submitted_for_review" && (
        <Card className="border-blue-300 bg-blue-50/40">
          <CardHeader>
            <CardTitle>Tinjau Hasil Pekerjaan</CardTitle>
            <CardDescription>
              Periksa file hasil pekerjaan di bawah. Anda dapat mengonfirmasi pekerjaan selesai atau meminta revisi
              sesuai batas paket ({remainingRevisions} sisa revisi).
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <Button variant="success" onClick={() => setCompleteModal(true)}>
              <CheckCircle2 className="h-4 w-4" />
              Konfirmasi Pekerjaan Selesai
            </Button>
            <Button
              variant="secondary"
              disabled={remainingRevisions <= 0}
              onClick={() => setRevModal(true)}
            >
              <RefreshCw className="h-4 w-4" />
              {remainingRevisions > 0
                ? `Minta Revisi (Sisa ${remainingRevisions}x)`
                : "Batas Revisi Paket Habis"}
            </Button>
            {remainingRevisions <= 0 && (
              <p className="text-xs font-medium text-amber-800">
                Kuota revisi paket ({order.revisionLimit}x) telah tercapai.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Aksi Kontekstual: Beri Ulasan setelah Selesai */}
      {order.status === "completed" && !order.reviewed && (
        <Card className="border-emerald-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-4 w-4 text-amber-500" />
              Berikan Rating &amp; Ulasan
            </CardTitle>
            <CardDescription>
              Bagikan pengalaman Anda untuk membantu mahasiswa membangun reputasi dan membantu UMKM lainnya.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-800">Rating</label>
                <StarRatingInput value={rating} onChange={setRating} />
              </div>
              <Textarea
                label="Ulasan Anda"
                placeholder="Ceritakan kualitas hasil desain, ketepatan waktu, dan komunikasi mahasiswa..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                required
              />
              <Button type="submit" loading={submittingReview}>
                Kirim Ulasan
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {detail.review && (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-sm">Ulasan Anda untuk Pesanan Ini</CardTitle>
              <Badge tone="success">Terkirim</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <StarRatingDisplay average={detail.review.rating} count={1} showCount={false} />
            <p className="mt-2 text-sm text-slate-800">{detail.review.comment}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <OrderDeliverablesCard detail={detail} />
          <OrderBriefCard detail={detail} />
          <OrderRevisionsCard detail={detail} />
        </div>
        <div className="space-y-6 lg:col-span-5">
          <OrderPaymentsCard detail={detail} />
          <OrderHistoryCard detail={detail} />
        </div>
      </div>

      {/* Modal Minta Revisi */}
      <Modal
        open={revModal}
        onClose={() => setRevModal(false)}
        title={`Ajukan Revisi (${order.revisionsUsed + 1} dari ${order.revisionLimit})`}
        description="Jelaskan bagian yang perlu diperbaiki secara spesifik agar mahasiswa mudah menindaklanjutinya."
      >
        <form onSubmit={handleRequestRevision} className="space-y-4">
          <Textarea
            label="Catatan Revisi"
            placeholder="Contoh: Mohon perbesar tulisan promo dan ganti warna tombol menjadi biru navy..."
            value={revNote}
            onChange={(e) => setRevNote(e.target.value)}
            required
          />
          <FileUpload
            label="Lampiran Pendukung (Opsional)"
            helper="JPG, PNG, WebP, atau PDF (maks. 4,5 MB, tersimpan privat)"
            purpose="order_revision"
            orderId={order.id}
            multiple
            value={revFiles}
            onChange={setRevFiles}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRevModal(false)}>
              Batal
            </Button>
            <Button type="submit" loading={submittingRev}>
              Kirim Permintaan Revisi
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={completeModal}
        onClose={() => setCompleteModal(false)}
        onConfirm={() => void handleComplete()}
        title="Konfirmasi Pekerjaan Selesai?"
        message="Setelah dikonfirmasi selesai, pesanan tidak dapat diminta revisi lagi dan Anda dapat memberikan rating serta ulasan."
        confirmLabel="Ya, Konfirmasi Selesai"
        variant="success"
        loading={completing}
      />

      <ConfirmModal
        open={cancelModal}
        onClose={() => setCancelModal(false)}
        onConfirm={() => void handleCancel()}
        title="Batalkan Pesanan?"
        message="Pesanan yang dibatalkan tidak dapat dilanjutkan kembali."
        confirmLabel="Ya, Batalkan Pesanan"
        variant="danger"
        loading={cancelling}
      >
        <Textarea
          label="Alasan Pembatalan"
          placeholder="Tuliskan alasan pembatalan..."
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          rows={3}
          required
        />
      </ConfirmModal>
    </div>
  );
}
