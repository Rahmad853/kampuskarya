import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Katalog Layanan Mahasiswa",
  description:
    "Cari dan bandingkan layanan desain grafis, konten media sosial, katalog digital, website, video, dan penulisan dari mahasiswa terverifikasi di seluruh Indonesia.",
};

export default function KatalogLayout({ children }: { children: React.ReactNode }) {
  return children;
}
