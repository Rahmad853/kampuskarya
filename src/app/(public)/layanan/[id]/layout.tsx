import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Detail Layanan & Paket Harga Tetap",
  description:
    "Periksa detail cakupan paket harga tetap, estimasi pengerjaan, batas revisi, portofolio penyedia, dan ulasan nyata layanan mahasiswa di KampusKarya.",
};

export default function ServiceDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
