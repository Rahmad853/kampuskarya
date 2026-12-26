"use client";

import { useCallback, useEffect, useState } from "react";
import { Edit2, Plus, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { errorMessage, slugify } from "@/lib/utils";
import { deleteCategory, saveCategory } from "@/services/admin.service";
import { listCategories } from "@/services/catalog.service";
import type { Category } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/FormControls";
import { ConfirmModal, Modal } from "@/components/ui/Modal";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DataTable, type Column } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";

export default function AdminCategoriesPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState("10");
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const [delTarget, setDelTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setCategories(await listCategories(false));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setSlug("");
    setDescription("");
    setSortOrder(String(categories.length + 1));
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setName(c.name);
    setSlug(c.slug);
    setDescription(c.description);
    setSortOrder(String(c.sortOrder));
    setIsActive(c.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      await saveCategory(user, {
        id: editing?.id,
        name,
        slug: slug || slugify(name),
        description,
        sortOrder: Number(sortOrder) || 10,
        isActive,
      });
      toast.success(editing ? "Kategori diperbarui." : "Kategori baru ditambahkan.");
      setModalOpen(false);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!user || !delTarget) return;
    setDeleting(true);
    try {
      await deleteCategory(user, delTarget.id);
      toast.info("Kategori dihapus.");
      setDelTarget(null);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const columns: Column<Category>[] = [
    { key: "order", header: "#", render: (c) => <span className="text-xs font-mono">{c.sortOrder}</span> },
    {
      key: "name",
      header: "Kategori",
      render: (c) => (
        <div>
          <p className="font-semibold text-slate-900">{c.name}</p>
          <p className="text-xs text-slate-500">/{c.slug}</p>
        </div>
      ),
    },
    { key: "desc", header: "Deskripsi", render: (c) => <span className="text-xs text-slate-600">{c.description}</span> },
    {
      key: "status",
      header: "Status",
      render: (c) => <Badge tone={c.isActive ? "success" : "neutral"}>{c.isActive ? "Aktif" : "Nonaktif"}</Badge>,
    },
    {
      key: "action",
      header: "Aksi",
      className: "text-right",
      render: (c) => (
        <div className="flex justify-end gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => openEdit(c)}>
            <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
            Edit
          </Button>
          <Button
            variant="danger"
            size="sm"
            aria-label={`Hapus kategori ${c.name}`}
            title={`Hapus kategori ${c.name}`}
            onClick={() => setDelTarget(c)}
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Kategori Layanan"
        description="Atur kategori jasa yang tampil pada katalog dan formulir pembuatan layanan mahasiswa."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Tambah Kategori
          </Button>
        }
      />

      {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={() => void load()} /> : <DataTable columns={columns} rows={categories} />}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Kategori" : "Tambah Kategori"}>
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Nama Kategori"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!editing) setSlug(slugify(e.target.value));
            }}
            required
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Slug URL" value={slug} onChange={(e) => setSlug(e.target.value)} required />
            <Input label="Urutan Tampil" type="number" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
          </div>
          <Textarea label="Deskripsi" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} required />
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4" />
            Kategori aktif dan tampil di katalog
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={saving}>
              Simpan
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(delTarget)}
        onClose={() => setDelTarget(null)}
        onConfirm={() => void handleDelete()}
        title="Hapus Kategori?"
        message={`Kategori "${delTarget?.name ?? ""}" hanya dapat dihapus jika tidak dipakai oleh layanan mana pun.`}
        confirmLabel="Hapus"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
}
