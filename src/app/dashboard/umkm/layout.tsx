"use client";

import {
  Building2,
  Compass,
  CreditCard,
  FilePlus2,
  LayoutDashboard,
  Receipt,
  Settings,
  ShoppingBag,
  Star,
} from "lucide-react";
import { RoleGuard } from "@/components/auth/RoleGuard";
import { DashboardShell, type NavLinkItem } from "@/components/layout/DashboardShell";

const navItems: NavLinkItem[] = [
  { href: "/dashboard/umkm", label: "Dashboard Utama", icon: <LayoutDashboard className="h-4 w-4" /> },
  { href: "/dashboard/umkm/profil", label: "Profil Usaha", icon: <Building2 className="h-4 w-4" /> },
  { href: "/dashboard/umkm/jelajahi", label: "Jelajahi Layanan", icon: <Compass className="h-4 w-4" /> },
  { href: "/dashboard/umkm/pesanan", label: "Pesanan Saya", icon: <ShoppingBag className="h-4 w-4" /> },
  { href: "/dashboard/umkm/pesanan/baru", label: "Buat Pesanan / Brief", icon: <FilePlus2 className="h-4 w-4" /> },
  { href: "/dashboard/umkm/pembayaran", label: "Pembayaran Simulasi", icon: <CreditCard className="h-4 w-4" /> },
  { href: "/dashboard/umkm/transaksi", label: "Riwayat Transaksi", icon: <Receipt className="h-4 w-4" /> },
  { href: "/dashboard/umkm/ulasan", label: "Ulasan", icon: <Star className="h-4 w-4" /> },
  { href: "/dashboard/umkm/pengaturan", label: "Pengaturan Akun", icon: <Settings className="h-4 w-4" /> },
];

export default function UmkmDashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowedRole="umkm">
      <DashboardShell navItems={navItems}>{children}</DashboardShell>
    </RoleGuard>
  );
}
