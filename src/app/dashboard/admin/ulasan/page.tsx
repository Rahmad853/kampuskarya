"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { errorMessage, formatDate } from "@/lib/utils";
import { listAllReviewsAdmin, moderateReview } from "@/services/admin.service";
import type { Review } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { StarRatingDisplay } from "@/components/ui/StarRating";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DataTable, type Column } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";

export default function AdminReviewsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setReviews(await listAllReviewsAdmin(user));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleToggle = async (r: Review) => {
    if (!user) return;
    try {
      const next = r.status === "published" ? "hidden" : "published";
      await moderateReview(
        user,
        r.id,
        next,
        next === "hidden" ? "Disembunyikan oleh moderator Admin." : "Ditampilkan kembali oleh Admin.",
      );
      toast.success(`Ulasan diubah menjadi ${next === "published" ? "Tampil" : "Disembunyikan"}.`);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const columns: Column<Review>[] = [
    {
      key: "reviewer",
      header: "UMKM & Layanan",
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.reviewerName}</p>
          <p className="text-xs text-slate-500">{r.serviceTitle}</p>
        </div>
      ),
    },
    { key: "rating", header: "Rating", render: (r) => <StarRatingDisplay average={r.rating} count={1} showCount={false} /> },
    { key: "comment", header: "Ulasan", render: (r) => <p className="max-w-md text-xs text-slate-700">{r.comment}</p> },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge tone={r.status === "published" ? "success" : "danger"}>
          {r.status === "published" ? "Tampil" : "Disembunyikan"}
        </Badge>
      ),
    },
    { key: "date", header: "Tanggal", render: (r) => <span className="text-xs">{formatDate(r.createdAt)}</span> },
    {
      key: "action",
      header: "Aksi",
      className: "text-right",
      render: (r) => (
        <Button size="sm" variant="secondary" onClick={() => void handleToggle(r)}>
          {r.status === "published" ? "Sembunyikan" : "Tampilkan"}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Manajemen Ulasan" description="Pantau dan moderasi ulasan pelanggan pada layanan mahasiswa." />
      {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={() => void load()} /> : <DataTable columns={columns} rows={reviews} empty="Belum ada ulasan." />}
    </div>
  );
}
