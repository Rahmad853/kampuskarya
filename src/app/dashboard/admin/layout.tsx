"use client";

import {
  Activity,
  BarChart3,
  CreditCard,
  FileBarChart,
  FolderTree,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Star,
  Users,
} from "lucide-react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { DashboardShell, type NavLinkItem } from "@/components/layout/DashboardShell";

const navItems: NavLinkItem[] = [
  { href: "/dashboard/admin", label: "Dashboard Statistik", icon: <BarChart3 className="h-4 w-4" /> },
  { href: "/dashboard/admin/pengguna", label: "Manajemen Pengguna", icon: <Users className="h-4 w-4" /> },
  { href: "/dashboard/admin/verifikasi", label: "Verifikasi Mahasiswa", icon: <ShieldCheck className="h-4 w-4" /> },
  { href: "/dashboard/admin/kategori", label: "Manajemen Kategori", icon: <FolderTree className="h-4 w-4" /> },
  { href: "/dashboard/admin/layanan", label: "Manajemen Layanan", icon: <Package className="h-4 w-4" /> },
  { href: "/dashboard/admin/pesanan", label: "Manajemen Pesanan", icon: <ShoppingBag className="h-4 w-4" /> },
  { href: "/dashboard/admin/pembayaran", label: "Verifikasi Pembayaran", icon: <CreditCard className="h-4 w-4" /> },
  { href: "/dashboard/admin/monitoring", label: "Monitoring Pekerjaan", icon: <Activity className="h-4 w-4" /> },
  { href: "/dashboard/admin/ulasan", label: "Manajemen Ulasan", icon: <Star className="h-4 w-4" /> },
  { href: "/dashboard/admin/laporan", label: "Laporan & Log Admin", icon: <FileBarChart className="h-4 w-4" /> },
  { href: "/dashboard/admin/pengaturan", label: "Pengaturan Akun", icon: <Settings className="h-4 w-4" /> },
];

export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRole="admin">
      <DashboardShell navItems={navItems}>{children}</DashboardShell>
    </RoleGuard>
  );
}
