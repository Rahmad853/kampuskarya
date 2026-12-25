"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Upload } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { IS_DEMO } from "@/lib/env";
import { errorMessage } from "@/lib/utils";
import { listOrdersForStudent, uploadDeliverable } from "@/services/order.service";
import type { Attachment, Order } from "@/types";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader } from "@/components/ui/Card";
import { FileUpload } from "@/components/ui/FileUpload";
import { Select, Textarea } from "@/components/ui/FormControls";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";

function StudentUploadContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();

  const [eligibleOrders, setEligibleOrders] = useState<Order[]>([]);
  const [orderId, setOrderId] = useState(searchParams.get("orderId") ?? "");
  const [files, setFiles] = useState<Attachment[]>([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const all = await listOrdersForStudent(user);
      const ready = all.filter((o) => o.status === "in_progress" || o.status === "revision_requested");
      setEligibleOrders(ready);
      const q = searchParams.get("orderId");
      if (q && ready.some((o) => o.id === q)) setOrderId(q);
      else if (ready[0]) setOrderId(ready[0].id);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user, searchParams]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !orderId) return;
    setSubmitting(true);
    try {
      await uploadDeliverable(user, orderId, { files, note });
      toast.success("Hasil pekerjaan berhasil diunggah dan dikirim untuk ditinjau UMKM!");
      router.push(`/dashboard/mahasiswa/pesanan/${orderId}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Upload Hasil Pekerjaan"
        description="Unggah file desain/karya final maupun perbaikan revisi untuk pesanan yang sedang aktif."
      />

      {eligibleOrders.length === 0 ? (
        <EmptyState
          title="Belum ada pesanan yang siap diunggah hasilnya"
          description="Anda dapat mengunggah hasil ketika pesanan berstatus 'Sedang Dikerjakan' atau 'Revisi Diminta'."
        />
      ) : (
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle>Formulir Pengiriman Hasil</CardTitle>
            <CardDescription>
              Status pesanan otomatis berubah menjadi &ldquo;Menunggu Review UMKM&rdquo; setelah dikirim.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Select label="Pilih Pesanan" value={orderId} onChange={(e) => setOrderId(e.target.value)} required>
                {eligibleOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.code} — {o.serviceTitle} ({o.umkmName})
                  </option>
                ))}
              </Select>

              <FileUpload
                label="File Hasil Pekerjaan"
                helper="Format JPG, PNG, WebP, PDF, atau ZIP (maks. 4,5 MB/file, tersimpan privat)"
                purpose="order_deliverable"
                orderId={orderId}
                multiple
                value={files}
                onChange={setFiles}
              />

              <Textarea
                label="Catatan Pengiriman"
                placeholder="Tuliskan penjelasan hasil pekerjaan atau poin revisi yang telah diperbaiki..."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                required
              />

              <div className="flex flex-wrap gap-2">
                <Button type="submit" loading={submitting}>
                  <Upload className="h-4 w-4" />
                  Kirim Hasil Pekerjaan
                </Button>
                {IS_DEMO && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setFiles([
                        { name: "contoh-hasil-karya.jpg", url: "/demo/svc-katalog-digital.jpg", contentType: "image/jpeg" },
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
    </div>
  );
}

export default function StudentUploadPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <StudentUploadContent />
    </Suspense>
  );
}
