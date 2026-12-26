import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ToastProvider } from "@/components/ui/Toast";

export const metadata: Metadata = {
  metadataBase: new URL("https://kampuskarya.vercel.app"),
  title: {
    default: "KampusKarya — Marketplace Jasa Digital Mahasiswa & UMKM",
    template: "%s | KampusKarya",
  },
  description:
    "KampusKarya menghubungkan mahasiswa dari berbagai perguruan tinggi di Indonesia dengan UMKM yang membutuhkan layanan kreatif dan digital melalui paket harga tetap, brief standar, dan pemantauan transparan.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <ToastProvider>
          <AuthProvider>{children}</AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
