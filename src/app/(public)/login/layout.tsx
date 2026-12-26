import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Masuk Akun",
  description: "Masuk ke akun UMKM, Mahasiswa, atau Admin KampusKarya untuk mengelola pesanan dan layanan digital.",
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
