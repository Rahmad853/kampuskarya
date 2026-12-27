"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FilePlus2, Search } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ALL_ORDER_STATUSES, ORDER_STATUS_META } from "@/lib/order-status";
import { errorMessage, formatDate, formatRupiah } from "@/lib/utils";
import { listOrdersForUmkm } from "@/services/order.service";
import type { Order, OrderStatus } from "@/types";
import { OrderStatusBadge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/FormControls";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { DataTable, Pagination, type Column } from "@/components/ui/Table";

const PAGE_SIZE = 8;

export default function UmkmOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setOrders(await listOrdersForUmkm(user));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          o.code.toLowerCase().includes(q) ||
          o.serviceTitle.toLowerCase().includes(q) ||
          o.studentName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, statusFilter, search]);

  useEffect(() => setPage(1), [statusFilter, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: Column<Order>[] = [
    {
      key: "code",
      header: "Pesanan",
      render: (o) => (
        <div>
          <Link href={`/dashboard/umkm/pesanan/${o.id}`} className="font-semibold text-navy-800 hover:underline">
            {o.code}
          </Link>
          <p className="text-xs text-slate-600 line-clamp-1">{o.serviceTitle}</p>
        </div>
      ),
    },
    {
      key: "student",
      header: "Mahasiswa",
      render: (o) => <span className="text-xs font-medium text-slate-800">{o.studentName}</span>,
    },
    {
      key: "pkg",
      header: "Paket & Harga",
      render: (o) => (
        <div className="text-xs">
          <p className="font-semibold text-slate-900">{formatRupiah(o.totalPrice)}</p>
          <p className="text-slate-500">
            {o.packageSnapshot.name} • Revisi {o.revisionsUsed}/{o.revisionLimit}
          </p>
        </div>
      ),
    },
    {
      key: "deadline",
      header: "Tenggat",
      render: (o) => <span className="text-xs">{formatDate(o.deadline)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (o) => <OrderStatusBadge status={o.status} />,
    },
    {
      key: "action",
      header: "Aksi",
      className: "text-right",
      render: (o) => (
        <Link href={`/dashboard/umkm/pesanan/${o.id}`} className={buttonClasses({ variant: "secondary", size: "sm" })}>
          Detail
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pesanan Saya"
        description="Pantau seluruh pesanan layanan digital, brief, pembayaran DP, dan revisi."
        actions={
          <Link href="/dashboard/umkm/pesanan/baru" className={buttonClasses()}>
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Buat Pesanan Baru
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-500" aria-hidden="true" />
          <Input
            aria-label="Cari pesanan"
            placeholder="Cari kode pesanan, nama layanan, atau mahasiswa..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select aria-label="Filter status pesanan" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">Semua Status</option>
          {ALL_ORDER_STATUSES.map((st: OrderStatus) => (
            <option key={st} value={st}>
              {ORDER_STATUS_META[st].label}
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : (
        <>
          <DataTable columns={columns} rows={paged} empty="Belum ada pesanan yang sesuai filter." />
          <Pagination page={page} totalItems={filtered.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
