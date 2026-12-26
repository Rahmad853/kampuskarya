"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { errorMessage, formatRupiah } from "@/lib/utils";
import { listAllServicesAdmin, moderateService } from "@/services/admin.service";
import type { ServiceStatus } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/FormControls";
import { Modal } from "@/components/ui/Modal";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DataTable, type Column } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";

type Row = Awaited<ReturnType<typeof listAllServicesAdmin>>[number];

export default function AdminServicesPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [target, setTarget] = useState<Row | null>(null);
  const [nextStatus, setNextStatus] = useState<ServiceStatus>("suspended");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setRows(await listAllServicesAdmin(user));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleModerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !target) return;
    setBusy(true);
    try {
      await moderateService(user, target.service.id, nextStatus, note);
      toast.success("Status layanan berhasil diperbarui.");
      setTarget(null);
      setNote("");
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<Row>[] = [
    {
      key: "svc",
      header: "Layanan",
      render: (r) => (
        <div>
          <Link href={`/layanan/${r.service.id}`} className="font-semibold text-navy-800 hover:underline">
            {r.service.title}
          </Link>
          <p className="text-xs text-slate-500">{r.category?.name ?? "-"}</p>
        </div>
      ),
    },
    { key: "student", header: "Mahasiswa", render: (r) => <span className="text-xs font-medium">{r.student?.fullName ?? "-"}</span> },
    {
      key: "price",
      header: "Rentang Harga",
      render: (r) => {
        const prices = r.service.packages.map((p) => p.price);
        return (
          <span className="text-xs font-semibold">
            {formatRupiah(Math.min(...prices))} – {formatRupiah(Math.max(...prices))}
          </span>
        );
      },
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge tone={r.service.status === "active" ? "success" : r.service.status === "suspended" ? "danger" : "neutral"}>
          {r.service.status === "active" ? "Aktif" : r.service.status === "suspended" ? "Ditangguhkan" : "Nonaktif"}
        </Badge>
      ),
    },
    {
      key: "action",
      header: "Moderasi",
      className: "text-right",
      render: (r) => (
        <Button
          size="sm"
          variant={r.service.status === "suspended" ? "success" : "danger"}
          onClick={() => {
            setTarget(r);
            setNextStatus(r.service.status === "suspended" ? "active" : "suspended");
            setNote(r.service.moderationNote ?? "");
          }}
        >
          {r.service.status === "suspended" ? "Aktifkan" : "Tangguhkan"}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Manajemen Katalog Layanan" description="Pantau dan moderasi seluruh layanan mahasiswa di katalog." />

      {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={() => void load()} /> : <DataTable columns={columns} rows={rows.map((r) => ({ ...r, id: r.service.id }))} />}

      <Modal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        title={nextStatus === "suspended" ? "Tangguhkan Layanan" : "Aktifkan Layanan"}
        description={target?.service.title}
      >
        <form onSubmit={handleModerate} className="space-y-4">
          <Textarea
            label="Catatan Moderasi"
            placeholder="Jelaskan alasan perubahan status untuk mahasiswa..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            required={nextStatus === "suspended"}
            rows={3}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setTarget(null)}>
              Batal
            </Button>
            <Button type="submit" variant={nextStatus === "suspended" ? "danger" : "success"} loading={busy}>
              Simpan Status
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
