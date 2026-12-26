import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Daftar Akun Gratis",
  description:
    "Daftar gratis sebagai UMKM pemesan jasa atau Mahasiswa penyedia layanan digital dari seluruh perguruan tinggi di Indonesia.",
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
