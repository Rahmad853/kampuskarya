import { Suspense } from "react";
import { CatalogBrowser } from "@/components/features/CatalogBrowser";
import { LoadingState } from "@/components/ui/StateViews";

export default function KatalogPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Suspense fallback={<LoadingState message="Memuat katalog layanan..." />}>
        <CatalogBrowser />
      </Suspense>
    </div>
  );
}
