"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { listCategories, listPublicServices } from "@/services/catalog.service";
import type { Category, ServiceListing } from "@/types";
import { errorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/StateViews";
import { Pagination } from "@/components/ui/Table";
import { ServiceCard } from "@/components/ui/ServiceCard";

const PAGE_SIZE = 6;

export function CatalogBrowser({
  compactHeader = false,
  cardHrefBuilder,
}: {
  compactHeader?: boolean;
  cardHrefBuilder?: (listing: ServiceListing) => string;
}) {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("kategori") ?? "all";
  const initialQuery = searchParams.get("q") ?? "";

  const [categories, setCategories] = useState<Category[]>([]);
  const [allListings, setAllListings] = useState<ServiceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState(initialQuery);
  const [categoryId, setCategoryId] = useState(initialCategory);
  const [priceRange, setPriceRange] = useState<string>("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"newest" | "price_asc" | "price_desc">("newest");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cats, svcs] = await Promise.all([listCategories(true), listPublicServices()]);
      setCategories(cats);
      setAllListings(svcs);
      // Jika parameter ?kategori berupa slug, cocokkan ke ID
      if (initialCategory !== "all") {
        const bySlug = cats.find((c) => c.slug === initialCategory || c.id === initialCategory);
        if (bySlug) setCategoryId(bySlug.id);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [initialCategory]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    let list = [...allListings];
    if (categoryId !== "all") {
      list = list.filter((l) => l.service.categoryId === categoryId);
    }
    if (verifiedOnly) {
      list = list.filter((l) => l.student?.verificationStatus === "verified");
    }
    if (priceRange === "under50") {
      list = list.filter((l) => l.startingPrice <= 50000);
    } else if (priceRange === "50to100") {
      list = list.filter((l) => l.startingPrice >= 50000 && l.startingPrice <= 100000);
    } else if (priceRange === "over100") {
      list = list.filter((l) => l.startingPrice > 100000);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (l) =>
          l.service.title.toLowerCase().includes(q) ||
          l.service.description.toLowerCase().includes(q) ||
          l.service.tags.some((t) => t.toLowerCase().includes(q)) ||
          (l.student?.fullName.toLowerCase().includes(q) ?? false) ||
          (l.category?.name.toLowerCase().includes(q) ?? false),
      );
    }
    if (sortBy === "price_asc") list.sort((a, b) => a.startingPrice - b.startingPrice);
    else if (sortBy === "price_desc") list.sort((a, b) => b.startingPrice - a.startingPrice);
    else list.sort((a, b) => b.service.createdAt.localeCompare(a.service.createdAt));
    return list;
  }, [allListings, categoryId, verifiedOnly, priceRange, search, sortBy]);

  useEffect(() => {
    setPage(1);
  }, [search, categoryId, priceRange, verifiedOnly, sortBy]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const resetFilters = () => {
    setSearch("");
    setCategoryId("all");
    setPriceRange("all");
    setVerifiedOnly(false);
    setSortBy("newest");
  };

  const hasFilter = search || categoryId !== "all" || priceRange !== "all" || verifiedOnly;

  return (
    <div className="space-y-6">
      {!compactHeader && (
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Katalog Layanan Digital</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Temukan layanan desain dan konten digital dari mahasiswa terverifikasi dengan paket harga tetap yang jelas.
          </p>
        </div>
      )}

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <Input
              aria-label="Cari layanan"
              placeholder="Cari poster, logo, menu, nama mahasiswa..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="md:col-span-3">
            <Select aria-label="Filter kategori" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="all">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select aria-label="Filter harga" value={priceRange} onChange={(e) => setPriceRange(e.target.value)}>
              <option value="all">Semua Harga</option>
              <option value="under50">&le; Rp50.000</option>
              <option value="50to100">Rp50.000 – Rp100.000</option>
              <option value="over100">&gt; Rp100.000</option>
            </Select>
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label="Urutkan layanan"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "newest" | "price_asc" | "price_desc")}
            >
              <option value="newest">Urutkan: Terbaru</option>
              <option value="price_asc">Harga Terendah</option>
              <option value="price_desc">Harga Tertinggi</option>
            </Select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={verifiedOnly}
              onChange={(e) => setVerifiedOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-navy-800 focus:ring-navy-700"
            />
            Hanya tampilkan mahasiswa terverifikasi
          </label>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {filtered.length} layanan ditemukan
            </span>
            {hasFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-semibold text-navy-800 hover:underline"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filter
              </button>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Memuat katalog layanan..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Tidak ada layanan yang cocok"
          description="Coba ubah kata kunci pencarian atau longgarkan filter kategori dan rentang harga."
          action={
            <Button variant="secondary" onClick={resetFilters}>
              Reset Semua Filter
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {paged.map((listing) => (
              <ServiceCard
                key={listing.service.id}
                listing={listing}
                href={cardHrefBuilder ? cardHrefBuilder(listing) : `/layanan/${listing.service.id}`}
              />
            ))}
          </div>
          <Pagination page={page} totalItems={filtered.length} pageSize={PAGE_SIZE} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
