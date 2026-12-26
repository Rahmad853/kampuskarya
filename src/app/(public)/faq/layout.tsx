import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FAQ — Pertanyaan Umum",
  description:
    "Jawaban pertanyaan seputar pemesanan jasa mahasiswa, verifikasi KTM, batas revisi terstruktur, dan simulasi pembayaran DP di KampusKarya.",
};

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return children;
}
