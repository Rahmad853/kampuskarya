"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { errorMessage, formatDate } from "@/lib/utils";
import { listOrdersForUmkm, listReviewsForUmkm, submitReview } from "@/services/order.service";
import type { Order, Review } from "@/types";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, PageHeader } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Modal";
import { StarRatingDisplay, StarRatingInput } from "@/components/ui/StarRating";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";

export default function UmkmReviewsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [targetOrder, setTargetOrder] = useState<Order | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [ords, revs] = await Promise.all([listOrdersForUmkm(user), listReviewsForUmkm(user)]);
      setOrders(ords);
      setReviews(revs);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const unreviewed = orders.filter((o) => o.status === "completed" && !o.reviewed);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !targetOrder) return;
    setSubmitting(true);
    try {
      await submitReview(user, targetOrder.id, { rating, comment });
      toast.success("Ulasan berhasil dipublikasikan!");
      setTargetOrder(null);
      setRating(5);
      setComment("");
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ulasan Saya"
        description="Berikan penilaian untuk pesanan yang sudah selesai dan lihat ulasan yang telah Anda kirim."
      />

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Menunggu Ulasan Anda ({unreviewed.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {unreviewed.length === 0 ? (
                <p className="text-sm text-slate-500">Semua pesanan selesai sudah Anda ulas.</p>
              ) : (
                <div className="space-y-3">
                  {unreviewed.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">{o.serviceTitle}</p>
                        <p className="text-xs text-slate-500">
                          {o.code} • Mahasiswa: {o.studentName} • Selesai {formatDate(o.completedAt)}
                        </p>
                      </div>
                      <Button size="sm" onClick={() => setTargetOrder(o)}>
                        <Star className="h-4 w-4" />
                        Tulis Ulasan
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Ulasan yang Telah Dikirim ({reviews.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {reviews.length === 0 ? (
                <EmptyState title="Belum ada ulasan" description="Ulasan yang Anda berikan akan tampil di sini." />
              ) : (
                <div className="divide-y divide-slate-100">
                  {reviews.map((r) => (
                    <div key={r.id} className="py-4 first:pt-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          href={`/layanan/${r.serviceId}`}
                          className="text-sm font-bold text-slate-900 hover:text-navy-800 hover:underline"
                        >
                          {r.serviceTitle}
                        </Link>
                        <span className="text-xs text-slate-500">{formatDate(r.createdAt)}</span>
                      </div>
                      <div className="mt-1">
                        <StarRatingDisplay average={r.rating} count={1} showCount={false} />
                      </div>
                      <p className="mt-2 text-sm text-slate-700">{r.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      <Modal
        open={Boolean(targetOrder)}
        onClose={() => setTargetOrder(null)}
        title="Beri Rating & Ulasan"
        description={targetOrder ? `${targetOrder.code} — ${targetOrder.serviceTitle}` : ""}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-800">Rating</label>
            <StarRatingInput value={rating} onChange={setRating} />
          </div>
          <Textarea
            label="Ulasan"
            placeholder="Bagaimana kualitas hasil dan komunikasi mahasiswa?"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTargetOrder(null)}>
              Batal
            </Button>
            <Button type="submit" loading={submitting}>
              Kirim Ulasan
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
