"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, ExternalLink, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { PAYMENT_METHOD_LABEL } from "@/lib/constants";
import { errorMessage, formatDate, formatRupiah } from "@/lib/utils";
import { listAllPayments, verifyPayment } from "@/services/order.service";
import type { PaymentSimulation } from "@/types";
import { Badge, PaymentStatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, PageHeader } from "@/components/ui/Card";
import { Select, Textarea } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Modal";
import { SimulationNotice } from "@/components/ui/Notices";
import { PrivateFileLink, PrivateImage } from "@/components/ui/PrivateFileView";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";

export default function AdminPaymentVerificationPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [payments, setPayments] = useState<PaymentSimulation[]>([]);
  const [filter, setFilter] = useState("pending");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selected, setSelected] = useState<PaymentSimulation | null>(null);
  const [decision, setDecision] = useState<"approved" | "rejected">("approved");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setPayments(await listAllPayments(user));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = payments.filter((p) => (filter === "all" ? true : p.status === filter));

  const openModal = (p: PaymentSimulation, dec: "approved" | "rejected") => {
    setSelected(p);
    setDecision(dec);
    setNote(dec === "approved" ? "Bukti DP simulasi sesuai ketentuan paket." : "");
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selected) return;
    setBusy(true);
    try {
      await verifyPayment(user, selected.id, decision, note);
      toast.success(
        decision === "approved"
          ? `Pembayaran simulasi ${selected.orderCode} disetujui. Pesanan masuk tahap Sedang Dikerjakan.`
          : `Pembayaran simulasi ${selected.orderCode} ditolak. UMKM dapat mengunggah ulang bukti.`,
      );
      setSelected(null);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Verifikasi Pembayaran DP (Simulasi)"
        description="Periksa bukti pembayaran simulasi yang diunggah UMKM dan catat keputusan verifikasi."
        actions={
          <Select
            aria-label="Filter status verifikasi pembayaran"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-52"
          >
            <option value="pending">Menunggu Verifikasi</option>
            <option value="approved">Disetujui</option>
            <option value="rejected">Ditolak</option>
            <option value="all">Semua Riwayat</option>
          </Select>
        }
      />

      <SimulationNotice />

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : filtered.length === 0 ? (
        <EmptyState title="Tidak ada data pembayaran pada filter ini" />
      ) : (
        <div className="space-y-4">
          {filtered.map((p) => (
            <Card key={p.id}>
              <CardContent className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
                <div className="flex items-start gap-4">
                  <PrivateFileLink url={p.proof.url} fileName={p.proof.name} orderId={p.orderId} className="shrink-0">
                    <PrivateImage
                      src={p.proof.url}
                      alt={p.proof.name}
                      orderId={p.orderId}
                      className="h-20 w-28 rounded-lg border border-slate-200 object-cover bg-slate-50"
                    />
                  </PrivateFileLink>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{p.orderCode}</span>
                      <Badge tone="warning">SIMULASI</Badge>
                      <PaymentStatusBadge status={p.status} />
                    </div>
                    <p className="text-sm font-bold text-navy-800">
                      DP {formatRupiah(p.amount)} ({p.dpPercent}% dari {formatRupiah(p.totalPrice)})
                    </p>
                    <p className="text-xs text-slate-600">
                      {PAYMENT_METHOD_LABEL[p.method]} • Pengirim: <strong>{p.senderName}</strong> • Diunggah{" "}
                      {formatDate(p.createdAt, true)}
                    </p>
                    {p.reviewNote && (
                      <p className="text-xs text-slate-700">
                        Verifikasi oleh {p.reviewedByName ?? "Admin"} ({formatDate(p.reviewedAt, true)}): {p.reviewNote}
                      </p>
                    )}
                    <PrivateFileLink
                      url={p.proof.url}
                      fileName={p.proof.name}
                      orderId={p.orderId}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Buka Bukti Ukuran Penuh
                    </PrivateFileLink>
                  </div>
                </div>

                {p.status === "pending" && (
                  <div className="flex flex-wrap gap-2">
                    <Button variant="success" size="sm" onClick={() => openModal(p, "approved")}>
                      <Check className="h-4 w-4" />
                      Setujui DP Simulasi
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => openModal(p, "rejected")}>
                      <X className="h-4 w-4" />
                      Tolak
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={decision === "approved" ? "Setujui Pembayaran DP Simulasi" : "Tolak Pembayaran DP Simulasi"}
        description={selected ? `${selected.orderCode} — ${formatRupiah(selected.amount)}` : ""}
      >
        <form onSubmit={handleConfirm} className="space-y-4">
          {selected && (
            <PrivateImage
              src={selected.proof.url}
              alt="Bukti DP Simulasi"
              orderId={selected.orderId}
              className="max-h-56 w-full rounded-lg border border-slate-200 object-contain bg-slate-50"
            />
          )}
          <Textarea
            label={decision === "approved" ? "Catatan Verifikasi (Opsional)" : "Alasan Penolakan (Wajib)"}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            required={decision === "rejected"}
            rows={3}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setSelected(null)}>
              Batal
            </Button>
            <Button type="submit" variant={decision === "approved" ? "success" : "danger"} loading={busy}>
              {decision === "approved" ? "Setujui & Mulai Pengerjaan" : "Tolak Bukti Pembayaran"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
