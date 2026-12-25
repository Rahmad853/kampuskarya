"use client";

import { Suspense } from "react";
import { CatalogBrowser } from "@/components/features/CatalogBrowser";
import { PageHeader } from "@/components/ui/Card";
import { LoadingState } from "@/components/ui/StateViews";

export default function UmkmExplorePage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Jelajahi Layanan Mahasiswa"
        description="Pilih layanan untuk melihat paket harga tetap dan langsung membuat pesanan dengan brief standar."
      />
      <Suspense fallback={<LoadingState message="Memuat katalog..." />}>
        <CatalogBrowser compactHeader />
      </Suspense>
    </div>
  );
}
