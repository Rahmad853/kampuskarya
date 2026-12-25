"use client";

import {
  Briefcase,
  FolderKanban,
  History,
  Inbox,
  LayoutDashboard,
  Package,
  Settings,
  Star,
  Upload,
  UserCheck,
} from "lucide-react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { DashboardShell, type NavLinkItem } from "@/components/layout/DashboardShell";

const navItems: NavLinkItem[] = [
  { href: "/dashboard/mahasiswa", label: "Dashboard Utama", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/dashboard/mahasiswa/profil", label: "Profil & Verifikasi", icon: <UserCheck className="h-4 w-4" /> },
  { href: "/dashboard/mahasiswa/portofolio", label: "Portofolio", icon: <FolderKanban className="h-4 w-4" /> },
  { href: "/dashboard/mahasiswa/layanan", label: "Paket Layanan", icon: <Package className="h-4 w-4" /> },
  { href: "/dashboard/mahasiswa/pesanan", label: "Pesanan Masuk", icon: <Inbox className="h-4 w-4" /> },
  { href: "/dashboard/mahasiswa/pekerjaan", label: "Pekerjaan Berlangsung", icon: <Briefcase className="h-4 w-4" /> },
  { href: "/dashboard/mahasiswa/upload", label: "Upload Hasil Kerja", icon: <Upload className="h-4 w-4" /> },
  { href: "/dashboard/mahasiswa/riwayat", label: "Riwayat & Pendapatan", icon: <History className="h-4 w-4" /> },
  { href: "/dashboard/mahasiswa/ulasan", label: "Ulasan Pelanggan", icon: <Star className="h-4 w-4" /> },
  { href: "/dashboard/mahasiswa/pengaturan", label: "Pengaturan Akun", icon: <Settings className="h-4 w-4" /> },
];

export default function StudentDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRole="student">
      <DashboardShell navItems={navItems}>{children}</DashboardShell>
    </RoleGuard>
  );
}
