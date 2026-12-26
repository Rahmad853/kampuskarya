"use client";

import { Download, ExternalLink, FileText, History, Image as ImageIcon, Lock, RefreshCw } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ACTOR_LABEL, ORDER_STATUS_META } from "@/lib/order-status";
import { PAYMENT_METHOD_LABEL } from "@/lib/constants";
import { formatDate, formatRupiah, isSafeHttpsUrl } from "@/lib/utils";
import type { OrderFullDetail } from "@/services/order.service";
import { Badge, OrderStatusBadge, PaymentStatusBadge } from "@/components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { PrivateFileLink, PrivateImage } from "@/components/ui/PrivateFileView";

export function OrderBriefCard({ detail }: { detail: OrderFullDetail }) {
  const { brief, order } = detail;
  if (!brief) {
    return (
      <Card>
        <CardContent className="text-sm text-slate-500">Data brief tidak tersedia.</CardContent>
      </Card>
    );
  }

  const rows = [
    ["Nama Pekerjaan", brief.title],
    ["Jenis Layanan", brief.serviceType],
    ["Paket Layanan", `${brief.packageName} (${formatRupiah(order.totalPrice)})`],
    ["Batas Revisi Paket", `${brief.revisionLimit} kali (terpakai ${order.revisionsUsed} kali)`],
    ["Tenggat Pekerjaan", formatDate(brief.deadline)],
    ["Ukuran / Format Hasil", brief.outputFormat],
    ["Warna / Konsep Diinginkan", brief.colorConcept],
    ["Tujuan Desain / Pekerjaan", brief.goal],
    ["Teks yang Harus Dimasukkan", brief.requiredText],
    ["Deskripsi Kebutuhan", brief.description],
    ["Catatan Tambahan", brief.notes || "-"],
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-navy-800" />
          Formulir Brief Pekerjaan
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {rows.map(([label, val]) => (
            <div key={label} className={val.length > 70 ? "sm:col-span-2" : ""}>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
              <dd className="mt-1 whitespace-pre-line text-sm text-slate-800">{val}</dd>
            </div>
          ))}
        </dl>

        {brief.referenceLinks.filter((u) => isSafeHttpsUrl(u)).length > 0 && (
          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tautan Referensi</p>
            <ul className="mt-2 space-y-1">
              {brief.referenceLinks
                .filter((u) => isSafeHttpsUrl(u))
                .map((url, idx) => (
                  <li key={idx}>
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-medium text-navy-700 hover:underline break-all"
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      {url}
                    </a>
                  </li>
                ))}
            </ul>
          </div>
        )}

        {brief.references.length > 0 && (
          <div className="border-t border-slate-100 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Lampiran Referensi</p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {brief.references.map((ref, idx) => (
                <PrivateFileLink
                  key={idx}
                  url={ref.url}
                  fileName={ref.name}
                  orderId={order.id}
                  className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-left text-xs font-medium text-slate-800 hover:border-navy-300"
                >
                  <ImageIcon className="h-4 w-4 shrink-0 text-navy-700" />
                  <span className="truncate">{ref.name}</span>
                </PrivateFileLink>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function OrderDeliverablesCard({ detail }: { detail: OrderFullDetail }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Hasil Pekerjaan ({detail.deliverables.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {detail.deliverables.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada hasil pekerjaan yang diunggah.</p>
        ) : (
          <div className="space-y-4">
            {detail.deliverables.map((d) => (
              <div key={d.id} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="navy">Versi {d.version}</Badge>
                  <span className="text-xs text-slate-500">{formatDate(d.createdAt, true)}</span>
                </div>
                <p className="mt-2 text-sm text-slate-800">{d.note}</p>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {d.files.map((f, idx) => {
                    const isImg =
                      f.contentType?.startsWith("image/") ||
                      /\.(png|jpe?g|webp)$/i.test(f.name) ||
                      f.url.startsWith("data:image/");
                    return (
                      <PrivateFileLink
                        key={idx}
                        url={f.url}
                        fileName={f.name}
                        orderId={detail.order.id}
                        className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-white p-2.5 text-left hover:border-navy-300"
                      >
                        {isImg ? (
                          <PrivateImage
                            src={f.url}
                            alt={f.name}
                            orderId={detail.order.id}
                            className="h-12 w-12 rounded object-cover border border-slate-200"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded bg-slate-100 text-slate-500">
                            <Download className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-slate-900">{f.name}</p>
                          <p className="text-[11px] font-medium text-navy-700">Buka / Unduh</p>
                        </div>
                      </PrivateFileLink>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function OrderRevisionsCard({ detail }: { detail: OrderFullDetail }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4 text-navy-800" />
          Riwayat Revisi ({detail.order.revisionsUsed} / {detail.order.revisionLimit})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {detail.revisions.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada permintaan revisi.</p>
        ) : (
          <div className="space-y-3">
            {detail.revisions.map((rev) => (
              <div key={rev.id} className="rounded-lg border border-slate-200 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">Revisi #{rev.revisionNumber}</span>
                    <Badge tone={rev.status === "resolved" ? "success" : "warning"}>
                      {rev.status === "resolved" ? "Selesai Diperbaiki" : "Menunggu Perbaikan"}
                    </Badge>
                  </div>
                  <span className="text-xs text-slate-500">{formatDate(rev.createdAt, true)}</span>
                </div>
                <p className="mt-2 text-sm text-slate-700">{rev.note}</p>
                {rev.attachments.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {rev.attachments.map((att, idx) => (
                      <PrivateFileLink
                        key={idx}
                        url={att.url}
                        fileName={att.name}
                        orderId={detail.order.id}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-navy-700 hover:border-navy-300"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        <span className="max-w-[180px] truncate">{att.name}</span>
                      </PrivateFileLink>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function OrderPaymentsCard({ detail }: { detail: OrderFullDetail }) {
  const { user } = useAuth();
  const canViewProof = Boolean(user && (user.role === "admin" || user.id === detail.order.umkmId));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Riwayat Pembayaran DP (Simulasi)</CardTitle>
      </CardHeader>
      <CardContent>
        {detail.payments.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada bukti pembayaran simulasi yang diunggah.</p>
        ) : (
          <div className="space-y-3">
            {detail.payments.map((p) => (
              <div key={p.id} className="rounded-lg border border-slate-200 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{formatRupiah(p.amount)}</span>
                    <Badge tone="warning">SIMULASI</Badge>
                    <PaymentStatusBadge status={p.status} />
                  </div>
                  <span className="text-xs text-slate-500">{formatDate(p.createdAt, true)}</span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  {PAYMENT_METHOD_LABEL[p.method]} • Pengirim: <strong>{p.senderName}</strong>
                </p>
                {p.reviewNote && (
                  <p className="mt-1.5 rounded bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700">
                    Catatan Admin ({p.reviewedByName ?? "Admin"}): {p.reviewNote}
                  </p>
                )}
                {canViewProof ? (
                  <PrivateFileLink
                    url={p.proof.url}
                    fileName={p.proof.name}
                    orderId={detail.order.id}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Lihat Bukti ({p.proof.name})
                  </PrivateFileLink>
                ) : (
                  <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <Lock className="h-3 w-3" />
                    Bukti pembayaran dilindungi (hanya UMKM pemesan &amp; Admin).
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function OrderHistoryCard({ detail }: { detail: OrderFullDetail }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <History className="h-4 w-4 text-navy-800" />
          Riwayat Perubahan Status
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="relative space-y-4 border-l border-slate-200 pl-5">
          {detail.history.map((h) => (
            <li key={h.id} className="relative">
              <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-navy-800" />
              <div className="flex flex-wrap items-center gap-2">
                {h.fromStatus && (
                  <>
                    <span className="text-xs text-slate-500">{ORDER_STATUS_META[h.fromStatus].label}</span>
                    <span className="text-xs text-slate-400">&rarr;</span>
                  </>
                )}
                <OrderStatusBadge status={h.toStatus} />
                <span className="text-xs text-slate-600">{formatDate(h.createdAt, true)}</span>
              </div>
              <p className="mt-1 text-xs text-slate-700">{h.note}</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Oleh: {h.changedByName} ({ACTOR_LABEL[h.changedByRole]})
              </p>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
