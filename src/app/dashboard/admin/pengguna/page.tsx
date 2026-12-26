"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ROLE_LABEL } from "@/lib/constants";
import { errorMessage, formatDate } from "@/lib/utils";
import { listAllUsers, updateUserStatus } from "@/services/admin.service";
import type { AppUser } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/FormControls";
import { ConfirmModal } from "@/components/ui/Modal";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DataTable, type Column } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";

export default function AdminUsersPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [target, setTarget] = useState<AppUser | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setUsers(await listAllUsers(user));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(
    () =>
      users.filter((u) => {
        if (roleFilter !== "all" && u.role !== roleFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          return u.displayName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
        }
        return true;
      }),
    [users, roleFilter, search],
  );

  const handleToggleStatus = async () => {
    if (!user || !target) return;
    setBusy(true);
    try {
      const next = target.status === "active" ? "suspended" : "active";
      await updateUserStatus(user, target.id, next);
      toast.success(`Status pengguna ${target.displayName} diubah menjadi ${next}.`);
      setTarget(null);
      await load();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<AppUser>[] = [
    {
      key: "name",
      header: "Pengguna",
      render: (u) => (
        <div>
          <p className="font-semibold text-slate-900">{u.displayName}</p>
          <p className="text-xs text-slate-500">{u.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Peran",
      render: (u) => (
        <Badge tone={u.role === "admin" ? "danger" : u.role === "student" ? "navy" : "success"}>
          {ROLE_LABEL[u.role]}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (u) => (
        <Badge tone={u.status === "active" ? "success" : "danger"}>
          {u.status === "active" ? "Aktif" : "Ditangguhkan"}
        </Badge>
      ),
    },
    { key: "date", header: "Terdaftar", render: (u) => <span className="text-xs">{formatDate(u.createdAt)}</span> },
    {
      key: "action",
      header: "Aksi",
      className: "text-right",
      render: (u) =>
        u.id === user?.id ? (
          <span className="text-xs font-medium text-slate-600">Akun Anda</span>
        ) : (
          <Button
            size="sm"
            variant={u.status === "active" ? "danger" : "success"}
            onClick={() => setTarget(u)}
          >
            {u.status === "active" ? "Tangguhkan" : "Aktifkan"}
          </Button>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Manajemen Pengguna" description="Kelola akun UMKM, Mahasiswa, dan status aktifnya." />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
          <Input
            aria-label="Cari pengguna"
            placeholder="Cari nama atau email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select aria-label="Filter peran pengguna" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="all">Semua Peran</option>
          <option value="umkm">UMKM</option>
          <option value="student">Mahasiswa</option>
          <option value="admin">Admin</option>
        </Select>
      </div>

      {loading ? <LoadingState /> : error ? <ErrorState message={error} onRetry={() => void load()} /> : <DataTable columns={columns} rows={filtered} />}

      <ConfirmModal
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        onConfirm={() => void handleToggleStatus()}
        title={target?.status === "active" ? "Tangguhkan Akun Pengguna?" : "Aktifkan Kembali Akun?"}
        message={`Pengguna ${target?.displayName ?? ""} akan diubah statusnya menjadi ${target?.status === "active" ? "ditangguhkan" : "aktif"}.`}
        confirmLabel={target?.status === "active" ? "Tangguhkan" : "Aktifkan"}
        variant={target?.status === "active" ? "danger" : "success"}
        loading={busy}
      />
    </div>
  );
}
