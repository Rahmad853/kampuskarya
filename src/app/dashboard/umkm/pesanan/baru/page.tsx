"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Clock, RefreshCw, Send } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { listPublicServices } from "@/services/catalog.service";
import { createOrderWithBrief } from "@/services/order.service";
import { addDays, errorMessage, formatRupiah, nowISO, toDateInput } from "@/lib/utils";
import type { Attachment, ServiceListing } from "@/types";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader } from "@/components/ui/Card";
import { FileUpload } from "@/components/ui/FileUpload";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { SimulationNotice } from "@/components/ui/Notices";
import { TransactionGuideCard } from "@/components/ui/TransactionGuide";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";

function NewOrderBriefForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();

  const [listings, setListings] = useState<ServiceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [serviceId, setServiceId] = useState(searchParams.get("serviceId") ?? searchParams.get("service") ?? "");
  const [packageId, setPackageId] = useState(searchParams.get("packageId") ?? "");

  // 12 field brief standar
  const [title, setTitle] = useState("");
  const [serviceType, setServiceType] = useState("");
  const [description, setDescription] = useState("");
  const [goal, setGoal] = useState("");
  const [references, setReferences] = useState<Attachment[]>([]);
  const [referenceLinksText, setReferenceLinksText] = useState("");
  const [outputFormat, setOutputFormat] = useState("");
  const [requiredText, setRequiredText] = useState("");
  const [colorConcept, setColorConcept] = useState("");
  const [deadline, setDeadline] = useState(toDateInput(addDays(nowISO(), 4)));
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listPublicServices();
      setListings(res);
      const qSvc = searchParams.get("serviceId") ?? searchParams.get("service");
      const initial = res.find((l) => l.service.id === qSvc) ?? res[0];
      if (initial) {
        setServiceId(initial.service.id);
        const qPkg = searchParams.get("packageId");
        const pkg = initial.service.packages.find((p) => p.id === qPkg) ?? initial.service.packages[0];
        setPackageId(pkg?.id ?? "");
        setServiceType(initial.category?.name ?? initial.service.title);
        if (pkg) setDeadline(toDateInput(addDays(nowISO(), Math.max(pkg.durationDays + 1, 2))));
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  const selectedListing = useMemo(
    () => listings.find((l) => l.service.id === serviceId) ?? null,
    [listings, serviceId],
  );

  const selectedPackage = useMemo(
    () => selectedListing?.service.packages.find((p) => p.id === packageId) ?? selectedListing?.service.packages[0] ?? null,
    [selectedListing, packageId],
  );

  const handleSelectService = (nextSvcId: string) => {
    setServiceId(nextSvcId);
    const next = listings.find((l) => l.service.id === nextSvcId);
    if (next) {
      const firstPkg = next.service.packages[0];
      setPackageId(firstPkg?.id ?? "");
      setServiceType(next.category?.name ?? next.service.title);
      if (firstPkg) setDeadline(toDateInput(addDays(nowISO(), Math.max(firstPkg.durationDays + 1, 2))));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedListing || !selectedPackage) return;
    setSubmitting(true);
    try {
      const referenceLinks = referenceLinksText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      const order = await createOrderWithBrief(user, {
        serviceId: selectedListing.service.id,
        packageId: selectedPackage.id,
        brief: {
          title,
          serviceType,
          description,
          goal,
          references,
          referenceLinks,
          outputFormat,
          requiredText,
          colorConcept,
          deadline,
          notes,
        },
      });
      toast.success(`Pesanan ${order.code} berhasil dibuat! Menunggu konfirmasi mahasiswa.`);
      router.push(`/dashboard/umkm/pesanan/${order.id}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState message="Menyiapkan formulir brief..." />;
  if (error) return <ErrorState message={error} onRetry={() => void loadServices()} />;

  const dpAmount = selectedPackage ? Math.round((selectedPackage.price * selectedPackage.dpPercent) / 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Formulir Brief Pemesanan"
        description="Lengkapi seluruh rincian kebutuhan pekerjaan agar mahasiswa dapat memahami pesanan secara tepat."
      />

      <TransactionGuideCard />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle>1. Pilih Layanan &amp; Paket</CardTitle>
              <CardDescription>Batas revisi dan harga mengikuti paket tetap yang Anda pilih.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Layanan"
                value={serviceId}
                onChange={(e) => handleSelectService(e.target.value)}
                required
              >
                {listings.map((l) => (
                  <option key={l.service.id} value={l.service.id}>
                    {l.service.title} — {l.student?.fullName ?? "Mahasiswa"}
                  </option>
                ))}
              </Select>

              <Select
                label="Paket Layanan"
                value={selectedPackage?.id ?? ""}
                onChange={(e) => setPackageId(e.target.value)}
                required
              >
                {selectedListing?.service.packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatRupiah(p.price)} (Maks. {p.revisions}x revisi)
                  </option>
                ))}
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>2. Brief Kerja Standar</CardTitle>
              <CardDescription>Seluruh informasi ini akan dikirim ke dashboard mahasiswa.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Nama Pekerjaan"
                  placeholder="Mis. Poster Promo Kopi Susu Akhir Pekan"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
                <Input
                  label="Jenis Layanan"
                  placeholder="Mis. Desain Poster Promosi"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  required
                />
              </div>

              <Textarea
                label="Deskripsi Kebutuhan"
                placeholder="Jelaskan detail produk, penawaran, dan gambaran hasil yang Anda butuhkan..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />

              <Input
                label="Tujuan Desain atau Pekerjaan"
                placeholder="Mis. Menarik pelanggan mahasiswa sekitar kampus untuk promo grand opening"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                required
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Ukuran atau Format Hasil"
                  placeholder="Mis. A4 Cetak (PDF) & Feed IG 4:5 (PNG)"
                  value={outputFormat}
                  onChange={(e) => setOutputFormat(e.target.value)}
                  required
                />
                <Input
                  label="Warna atau Konsep yang Diinginkan"
                  placeholder="Mis. Minimalis, latar putih & navy, modern"
                  value={colorConcept}
                  onChange={(e) => setColorConcept(e.target.value)}
                  required
                />
              </div>

              <Textarea
                label="Teks yang Harus Dimasukkan"
                placeholder="Tuliskan judul, harga, kontak WhatsApp, alamat, atau slogan yang wajib ada..."
                value={requiredText}
                onChange={(e) => setRequiredText(e.target.value)}
                rows={3}
                required
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Tenggat Pekerjaan"
                  type="date"
                  min={toDateInput(nowISO())}
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  required
                />
                <Input
                  label="Batas Revisi (Sesuai Paket)"
                  value={selectedPackage ? `Maksimal ${selectedPackage.revisions} kali revisi` : "-"}
                  disabled
                  helper="Mengikuti ketentuan paket layanan (tidak ada revisi tanpa batas)."
                />
              </div>

              <FileUpload
                label="Referensi Gambar (Opsional)"
                helper="Unggah contoh gaya desain atau foto produk JPG/PNG/WebP/PDF (maks. 5 file, 4,5 MB/file, privat)"
                purpose="order_brief_reference"
                multiple
                value={references}
                onChange={setReferences}
              />

              <Textarea
                label="Tautan Referensi Tambahan (Opsional)"
                placeholder="Tempel tautan inspirasi (1 tautan per baris)"
                value={referenceLinksText}
                onChange={(e) => setReferenceLinksText(e.target.value)}
                rows={2}
              />

              <Textarea
                label="Catatan Tambahan (Opsional)"
                placeholder="Informasi tambahan lain yang perlu diperhatikan mahasiswa..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
              />
            </CardContent>
          </Card>
        </div>

        {/* Ringkasan Paket */}
        <div className="lg:col-span-4">
          <div className="sticky top-24 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Ringkasan Pesanan</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {selectedListing && selectedPackage ? (
                  <>
                    <div>
                      <p className="font-bold text-slate-900">{selectedListing.service.title}</p>
                      <p className="text-xs text-slate-500">Penyedia: {selectedListing.student?.fullName}</p>
                    </div>
                    <div className="space-y-1.5 border-y border-slate-100 py-3 text-xs">
                      <div className="flex justify-between">
                        <span className="text-slate-600">Paket</span>
                        <span className="font-semibold text-slate-900">{selectedPackage.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <Clock className="h-3.5 w-3.5" /> Estimasi
                        </span>
                        <span className="font-semibold text-slate-900">{selectedPackage.durationDays} hari</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <RefreshCw className="h-3.5 w-3.5" /> Batas Revisi
                        </span>
                        <span className="font-semibold text-slate-900">Maks. {selectedPackage.revisions} kali</span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Total Harga Paket</span>
                        <span className="font-bold text-slate-900">{formatRupiah(selectedPackage.price)}</span>
                      </div>
                      <div className="flex justify-between text-xs text-slate-600">
                        <span>DP Awal ({selectedPackage.dpPercent}%)</span>
                        <span className="font-semibold text-navy-800">{formatRupiah(dpAmount)}</span>
                      </div>
                    </div>
                    <Button type="submit" size="lg" className="w-full" loading={submitting}>
                      <Send className="h-4 w-4" />
                      Kirim Pesanan &amp; Brief
                    </Button>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">Pilih layanan terlebih dahulu.</p>
                )}
              </CardContent>
            </Card>
            <SimulationNotice compact />
          </div>
        </div>
      </form>
    </div>
  );
}

export default function UmkmNewOrderPage() {
  return (
    <Suspense fallback={<LoadingState message="Memuat formulir pemesanan..." />}>
      <NewOrderBriefForm />
    </Suspense>
  );
}
