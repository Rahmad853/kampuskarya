import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Verifikasi Email Akun",
  description:
    "Verifikasi alamat email Anda untuk mengaktifkan akun UMKM atau Mahasiswa di KampusKarya.",
};

export default function VerifyEmailLayout({ children }: { children: React.ReactNode }) {
  return children;
}
