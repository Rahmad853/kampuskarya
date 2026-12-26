"use client";

import { useCallback, useEffect, useState } from "react";
import { Edit2, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { IS_DEMO } from "@/lib/env";
import { errorMessage } from "@/lib/utils";
import { listCategories } from "@/services/catalog.service";
import { deletePortfolio, listMyPortfolios, savePortfolio } from "@/services/provider.service";
import type { Attachment, Category, Portfolio } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { FileUpload } from "@/components/ui/FileUpload";
import { Input, Select, Textarea } from "@/components/ui/FormControls";
import { ConfirmModal, Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { useToast } from "@/components/ui/Toast";

export default function StudentPortfolioPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [items, setItems] = useState<Portfolio[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Portfolio | null>(null);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [description, setDescription] = useState("");
  const [projectYear, setProjectYear] = useState(String(new Date().getFullYear()));
  const [images, setImages] = useState<Attachment[]>([]);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Portfolio | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [pfs, cats] = await Promise.all([listMyPortfolios(user), listCategories(false)]);
      setItems(pfs);
      setCategories(cats);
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
    setProjectYear(String(new Date().getFullYear()));
    setImages([]);
    setModalOpen(true);
  };

  const openEdit = (pf: Portfolio) => {
    setEditing(pf);
    setTitle(pf.title);
    setCategoryId(pf.categoryId);
    setDescription(pf.description);
    setProjectYear(pf.projectYear ? String(pf.projectYear) : "");
    setImages(pf.imageUrls.map((url, idx) => ({ name: `gambar-${idx + 1}`, url })));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await savePortfolio(user, {
        id: editing?.id,
        title,
        categoryId,
        description,
        imageUrls: images.map((i) => i.url),
        projectYear: projectYear ? Number(projectYear) : null,
      });
      toast.success(editing ? "Portofolio diperbarui." : "Portofolio baru ditambahkan.");
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !deleteTarget) return;
    setDeleting(true);
    try {
      await deletePortfolio(user, deleteTarget.id);
      toast.info("Portofolio dihapus.");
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
        title="Manajemen Portofolio"
        description="Unggah karya terbaik Anda agar calon pelanggan UMKM dapat menilai kualitas desain Anda."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Tambah Portofolio
          </Button>
        }
      />

      {loading ? (
        <LoadingState message="Memuat portofolio..." variant="cards" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Belum ada portofolio"
          description="Tambahkan minimal 1 contoh karya agar profil publik Anda terlihat meyakinkan."
          action={<Button onClick={openCreate}>Tambah Portofolio Pertama</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((pf) => (
            <div key={pf.id} className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="aspect-[4/3] bg-slate-100">
                <img src={pf.imageUrls[0]} alt={pf.title} className="h-full w-full object-cover" />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="navy">{catMap.get(pf.categoryId) ?? "Karya"}</Badge>
                  {pf.projectYear && <span className="text-xs text-slate-600">{pf.projectYear}</span>}
                </div>
                <h3 className="mt-2 text-sm font-bold text-slate-900">{pf.title}</h3>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">{pf.description}</p>
                <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  <Button variant="secondary" size="sm" onClick={() => openEdit(pf)}>
                    <Edit2 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => setDeleteTarget(pf)}>
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Portofolio" : "Tambah Portofolio Baru"}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Judul Karya" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select label="Kategori" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Input
              label="Tahun Pengerjaan"
              type="number"
              min={2018}
              max={2030}
              value={projectYear}
              onChange={(e) => setProjectYear(e.target.value)}
            />
          </div>
          <Textarea label="Deskripsi Karya" value={description} onChange={(e) => setDescription(e.target.value)} required />
          <div className="space-y-2">
            <FileUpload
              label="Gambar Portofolio"
              helper="Unggah 1–6 gambar JPG, PNG, atau WebP (maks. 4,5 MB/file)"
              purpose="portfolio_media"
              required
              multiple
              maxFiles={6}
              value={images}
              onChange={setImages}
            />
            {IS_DEMO && (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  setImages([
                    { name: "contoh-portofolio.jpg", url: "/demo/pf-kemasan.jpg", contentType: "image/jpeg" },
                  ])
                }
              >
                Pakai Contoh Gambar (DEMO)
              </Button>
            )}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={saving}>
              Simpan Portofolio
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Hapus Portofolio?"
        message={`Portofolio "${deleteTarget?.title ?? ""}" akan dihapus dari profil publik Anda.`}
        confirmLabel="Hapus"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
