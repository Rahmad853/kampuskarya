import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Lengkapi Profil Akun",
  description:
    "Pilih peran UMKM atau Mahasiswa dan lengkapi profil Anda setelah masuk dengan akun Google di KampusKarya.",
};

export default function CompleteProfileLayout({ children }: { children: React.ReactNode }) {
  return children;
}
