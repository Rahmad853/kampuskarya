"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { errorMessage, formatDate } from "@/lib/utils";
import { computeRatingSummary } from "@/services/helpers";
import { listReviewsForStudent } from "@/services/order.service";
import type { Review } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, PageHeader } from "@/components/ui/Card";
import { StarRatingDisplay } from "@/components/ui/StarRating";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";

export default function StudentReviewsPage() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setReviews(await listReviewsForStudent(user));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = computeRatingSummary(reviews);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ulasan Pelanggan"
        description="Ulasan asli dari UMKM yang telah menyelesaikan pesanan bersama Anda."
      />

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Semua Ulasan ({reviews.length})</CardTitle>
            <StarRatingDisplay average={summary.average} count={summary.count} />
          </CardHeader>
          <CardContent>
            {reviews.length === 0 ? (
              <EmptyState
                title="Belum memiliki ulasan"
                description="Selesaikan pesanan pertama Anda agar pelanggan UMKM dapat memberikan rating dan ulasan."
              />
            ) : (
              <div className="divide-y divide-slate-100">
                {reviews.map((rev) => (
                  <div key={rev.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{rev.reviewerName}</p>
                        <p className="text-xs text-slate-500">{rev.serviceTitle}</p>
                      </div>
                      <span className="text-xs text-slate-500">{formatDate(rev.createdAt)}</span>
                    </div>
                    <div className="mt-1">
                      <StarRatingDisplay average={rev.rating} count={1} showCount={false} />
                    </div>
                    <p className="mt-2 text-sm text-slate-700">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
