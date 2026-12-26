import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Profil & Portofolio Mahasiswa",
  description:
    "Lihat latar belakang akademik, keahlian digital, galeri portofolio, layanan aktif, dan ulasan pelanggan mahasiswa penyedia jasa di KampusKarya.",
};

export default function StudentPublicLayout({ children }: { children: React.ReactNode }) {
  return children;
}
