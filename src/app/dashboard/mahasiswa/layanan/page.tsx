"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Edit2, Info, Plus, Power, ShieldAlert, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  calculateCommission,
  formatCommissionRuleSummary,
  resolveApplicableRule,
} from "@/lib/commission";
import { COMMISSION_SCOPE_LABEL, DP_MAX, DP_MIN, REVISION_MAX } from "@/lib/constants";
import { IS_DEMO } from "@/lib/env";
import { errorMessage, formatRupiah, randomId } from "@/lib/utils";
import { listCategories } from "@/services/catalog.service";
import { getCommissionRules } from "@/services/commission.service";
import { deleteService, listMyServices, saveService, toggleServiceStatus } from "@/services/provider.service";
import type { Attachment, Category, CommissionRule, PackageTier, Service, ServicePackage } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { FileUpload } from "@/components/ui/FileUpload";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { ConfirmModal, Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";

type EditablePackage = ServicePackage & { featuresText: string };

function makeDefaultPackage(tier: PackageTier): EditablePackage {
  const defaults: Record<PackageTier, { name: string; price: number; days: number; rev: number }> = {
    basic: { name: "Paket Dasar", price: 35000, days: 2, rev: 1 },
    standard: { name: "Paket Standar", price: 75000, days: 3, rev: 2 },
    premium: { name: "Paket Lengkap", price: 125000, days: 5, rev: 3 },
  };
  const d = defaults[tier];
  const initialFeatures = ["1 konsep desain", "File PNG/JPG HD"];
  return {
    id: `pkg-${randomId(8)}`,
    tier,
    name: d.name,
    description: "Hasil desain resolusi tinggi sesuai brief.",
    price: d.price,
    durationDays: d.days,
    revisions: d.rev,
    dpPercent: 50,
    features: initialFeatures,
    featuresText: initialFeatures.join("\n"),
  };
}

export default function StudentServicesPage() {
  const { user, studentProfile } = useAuth();
  const toast = useToast();
  const isVerified = studentProfile?.verificationStatus === "verified";

  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [commissionRules, setCommissionRules] = useState<CommissionRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [thumbFiles, setThumbFiles] = useState<Attachment[]>([]);
  const [packages, setPackages] = useState<EditablePackage[]>([makeDefaultPackage("basic")]);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Service | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [svcs, cats, commBundle] = await Promise.all([
        listMyServices(user),
        listCategories(true),
        getCommissionRules(user, false).catch(() => null),
      ]);
      setServices(svcs);
      setCategories(cats);
      setCommissionRules(commBundle?.rules ?? []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setCategoryId(categories[0]?.id ?? "");
    setDescription("");
    setTagsText("");
    setThumbFiles([]);
    setPackages([makeDefaultPackage("basic"), makeDefaultPackage("standard")]);
    setModalOpen(true);
  };

  const openEdit = (svc: Service) => {
    setEditing(svc);
    setTitle(svc.title);
    setCategoryId(svc.categoryId);
    setDescription(svc.description);
    setTagsText(svc.tags.join(", "));
    setThumbFiles(svc.thumbnailUrl ? [{ name: "thumbnail", url: svc.thumbnailUrl }] : []);
    setPackages(
      svc.packages.map((p) => ({
        ...p,
        features: [...p.features],
        featuresText: p.features.join("\n"),
      })),
    );
    setModalOpen(true);
  };

  const updatePkg = (idx: number, patch: Partial<EditablePackage>) => {
    setPackages((prev) => prev.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const addPackage = () => {
    if (packages.length >= 3) return;
    const tiers: PackageTier[] = ["basic", "standard", "premium"];
    const nextTier = tiers.find((t) => !packages.some((p) => p.tier === t)) ?? "premium";
    setPackages((prev) => [...prev, makeDefaultPackage(nextTier)]);
  };

  const removePackage = (idx: number) => {
    if (packages.length <= 1) return;
    setPackages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const tags = tagsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const normalizedPackages: ServicePackage[] = packages.map(({ featuresText, ...rest }) => ({
        ...rest,
        features: featuresText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      }));
      await saveService(user, {
        id: editing?.id,
        title,
        categoryId,
        description,
        thumbnailUrl: thumbFiles[0]?.url ?? "",
        galleryUrls: thumbFiles.map((t) => t.url),
        packages: normalizedPackages,
        tags,
      });
      toast.success(editing ? "Layanan berhasil diperbarui." : "Layanan baru berhasil dibuat.");
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (svc: Service) => {
    if (!user) return;
    try {
      const updated = await toggleServiceStatus(user, svc.id);
      toast.success(`Layanan kini berstatus ${updated.status === "active" ? "Aktif" : "Nonaktif"}.`);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await deleteService(user, deleteTarget.id);
      toast.info("Layanan dihapus.");
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const catMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Paket Layanan"
        description="Buat dan kelola layanan digital Anda dengan paket harga tetap, durasi, dan batas revisi terbatas (0–5 kali)."
        actions={
          <Button onClick={openCreate} disabled={!isVerified}>
            <Plus className="h-4 w-4" />
            Buat Layanan Baru
          </Button>
        }
      />

      {!isVerified && (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="text-sm font-bold text-amber-950">Verifikasi KTM Diperlukan untuk Menerbitkan Layanan</p>
              <p className="text-xs text-amber-900">
                Sesuai konsep layanan mahasiswa terverifikasi, Anda hanya dapat membuat atau mengaktifkan paket layanan
                setelah pengajuan verifikasi KTM Anda disetujui oleh Admin.
              </p>
            </div>
          </div>
          <Link href="/dashboard/mahasiswa/profil">
            <Button size="sm" variant="secondary">
              Ajukan Verifikasi KTM
            </Button>
          </Link>
        </div>
      )}

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : services.length === 0 ? (
        <EmptyState
          title="Belum ada layanan"
          description={
            isVerified
              ? "Buat paket layanan pertama Anda agar UMKM dapat menemukan dan memesan jasa Anda."
              : "Selesaikan verifikasi KTM oleh Admin terlebih dahulu untuk mulai menerbitkan layanan."
          }
          action={
            isVerified ? (
              <Button onClick={openCreate}>Buat Layanan Pertama</Button>
            ) : (
              <Link href="/dashboard/mahasiswa/profil">
                <Button variant="secondary">Buka Profil &amp; Verifikasi</Button>
              </Link>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {services.map((svc) => {
            const minPrice = Math.min(...svc.packages.map((p) => p.price));
            return (
              <div key={svc.id} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex gap-4 p-4">
                  <img
                    src={svc.thumbnailUrl}
                    alt={svc.title}
                    className="h-24 w-32 shrink-0 rounded-lg border border-slate-200 object-cover bg-slate-100"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={svc.status === "active" ? "success" : svc.status === "suspended" ? "danger" : "neutral"}>
                        {svc.status === "active" ? "Aktif" : svc.status === "suspended" ? "Ditangguhkan" : "Nonaktif"}
                      </Badge>
                      <span className="text-xs text-slate-500">{catMap.get(svc.categoryId) ?? "Kategori"}</span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-slate-900 line-clamp-2">{svc.title}</h3>
                    <p className="mt-1 text-xs text-slate-600">
                      {svc.packages.length} paket • Mulai <strong className="text-navy-800">{formatRupiah(minPrice)}</strong>
                    </p>
                    {svc.moderationNote && (
                      <p className="mt-1 text-xs font-medium text-red-700">Catatan Admin: {svc.moderationNote}</p>
                    )}
                  </div>
                </div>
                <div className="mt-auto flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={svc.status === "suspended" || (svc.status !== "active" && !isVerified)}
                    onClick={() => void handleToggle(svc)}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {svc.status === "active" ? "Nonaktifkan" : "Aktifkan"}
                  </Button>
                  <Button variant="secondary" size="sm" onClick={() => openEdit(svc)}>
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setDeleteTarget(svc)}>
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Layanan & Paket" : "Buat Layanan Baru"}
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Judul Layanan" value={title} onChange={(e) => setTitle(e.target.value)} required />
            <Select label="Kategori" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <Textarea
            label="Deskripsi Layanan"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />

          <Input
            label="Tag Pencarian (pisahkan dengan koma)"
            placeholder="poster, promosi, kuliner, umkm"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
          />

          <div className="space-y-2">
            <FileUpload
              label="Thumbnail Layanan"
              helper="Unggah gambar utama layanan JPG/PNG/WebP (maks. 4,5 MB, rasio 4:3 disarankan)"
              purpose="service_media"
              required
              value={thumbFiles}
              onChange={setThumbFiles}
            />
            {IS_DEMO && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setThumbFiles([
                    { name: "contoh-thumbnail-layanan.jpg", url: "/demo/svc-poster-kopi.jpg", contentType: "image/jpeg" },
                  ])
                }
              >
                Pakai Contoh Thumbnail (DEMO)
              </Button>
            )}
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900">Paket Harga Tetap (1–3 Paket)</h4>
                <p className="text-xs text-slate-500">
                  Batas revisi wajib ditentukan secara terbatas (maks. {REVISION_MAX} kali).
                </p>
              </div>
              {packages.length < 3 && (
                <Button type="button" variant="secondary" size="sm" onClick={addPackage}>
                  <Plus className="h-3.5 w-3.5" />
                  Tambah Paket
                </Button>
              )}
            </div>

            {packages.map((pkg, idx) => (
              <div key={pkg.id} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-navy-800">Paket #{idx + 1}</span>
                  {packages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePackage(idx)}
                      className="text-xs font-semibold text-red-700 hover:underline"
                    >
                      Hapus Paket
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <Input
                    label="Nama Paket"
                    value={pkg.name}
                    onChange={(e) => updatePkg(idx, { name: e.target.value })}
                    required
                  />
                  <Input
                    label="Harga (Rp)"
                    type="number"
                    min={10000}
                    step={5000}
                    value={pkg.price}
                    onChange={(e) => updatePkg(idx, { price: Number(e.target.value) })}
                    required
                  />
                  <Input
                    label="Durasi (Hari)"
                    type="number"
                    min={1}
                    max={60}
                    value={pkg.durationDays}
                    onChange={(e) => updatePkg(idx, { durationDays: Number(e.target.value) })}
                    required
                  />
                  <Input
                    label={`Batas Revisi (0–${REVISION_MAX})`}
                    type="number"
                    min={0}
                    max={REVISION_MAX}
                    value={pkg.revisions}
                    onChange={(e) => updatePkg(idx, { revisions: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Input
                    label={`DP Simulasi (${DP_MIN}–${DP_MAX}%)`}
                    type="number"
                    min={DP_MIN}
                    max={DP_MAX}
                    value={pkg.dpPercent}
                    onChange={(e) => updatePkg(idx, { dpPercent: Number(e.target.value) })}
                    required
                  />
                  <div className="sm:col-span-2">
                    <Input
                      label="Deskripsi Singkat Paket"
                      value={pkg.description}
                      onChange={(e) => updatePkg(idx, { description: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <Textarea
                  label="Cakupan Paket (1 poin per baris)"
                  rows={3}
                  value={pkg.featuresText}
                  onChange={(e) => updatePkg(idx, { featuresText: e.target.value })}
                  required
                />

                {/* Perkiraan Komisi Transaksi & Pendapatan Bersih Mahasiswa */}
                {(() => {
                  const applicableRule = resolveApplicableRule(commissionRules, {
                    serviceId: editing?.id ?? null,
                    categoryId: categoryId || null,
                  });
                  const validPrice = Number.isFinite(pkg.price) && pkg.price >= 0 ? Math.trunc(pkg.price) : 0;
                  try {
                    const preview = calculateCommission(validPrice, applicableRule);
                    return (
                      <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-navy-900">
                            <Info className="h-3.5 w-3.5 text-navy-700" aria-hidden="true" />
                            Perkiraan Komisi &amp; Pendapatan Bersih (saat pesanan selesai)
                          </span>
                          <span className="text-[11px] text-slate-600">
                            Aturan {COMMISSION_SCOPE_LABEL[preview.rule.scope]}: {formatCommissionRuleSummary(preview.rule)}
                          </span>
                        </div>
                        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <div className="rounded-md bg-slate-50 px-2.5 py-2">
                            <p className="text-[11px] text-slate-600">Harga Dibayar UMKM</p>
                            <p className="font-bold text-slate-900">{formatRupiah(preview.grossAmount)}</p>
                          </div>
                          <div className="rounded-md bg-slate-50 px-2.5 py-2">
                            <p className="text-[11px] text-slate-600">Perkiraan Komisi</p>
                            <p className="font-bold text-navy-800">- {formatRupiah(preview.commissionAmount)}</p>
                          </div>
                          <div className="rounded-md bg-emerald-50 px-2.5 py-2">
                            <p className="text-[11px] text-emerald-900">Pendapatan Bersih Anda</p>
                            <p className="font-bold text-emerald-800">{formatRupiah(preview.studentNetAmount)}</p>
                          </div>
                        </div>
                      </div>
                    );
                  } catch (err) {
                    return (
                      <div
                        role="alert"
                        className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
                      >
                        <strong>Perhatian tarif komisi:</strong> {errorMessage(err)}
                      </div>
                    );
                  }
                })()}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={saving}>
              Simpan Layanan
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Hapus Layanan?"
        message={`Layanan "${deleteTarget?.title ?? ""}" akan dihapus dari katalog.`}
        confirmLabel="Hapus"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
