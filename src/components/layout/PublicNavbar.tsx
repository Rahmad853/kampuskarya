"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Briefcase, LayoutDashboard, LogOut, MailCheck, Menu, UserCheck, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ROLE_HOME } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Button, buttonClasses } from "@/components/ui/Button";

const navItems = [
  { href: "/", label: "Beranda" },
  { href: "/katalog", label: "Katalog Layanan" },
  { href: "/cara-kerja", label: "Cara Kerja" },
  { href: "/tentang", label: "Tentang" },
  { href: "/faq", label: "FAQ" },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { uid, user, needsProfileCompletion, needsEmailVerification, signOut } = useAuth();
  const [open, setOpen] = useState(false);

  const primaryCta = user
    ? needsEmailVerification
      ? { href: "/verifikasi-email", label: "Verifikasi Email", icon: MailCheck }
      : { href: ROLE_HOME[user.role], label: "Dashboard Saya", icon: LayoutDashboard }
    : uid && needsProfileCompletion
      ? { href: "/lengkapi-profil", label: "Lengkapi Profil", icon: UserCheck }
      : null;

  const handleLogout = async () => {
    await signOut();
    setOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-800 text-white">
            <Briefcase className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-navy-900">KampusKarya</span>
            <span className="hidden text-[11px] font-medium text-slate-600 sm:block">
              Mahasiswa &amp; UMKM Digital
            </span>
          </div>
        </Link>

        {/* Tampil penuh mulai lg (1024px) agar tidak pecah 2 baris di tablet 768px */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi utama">
          {navItems.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active ? "bg-navy-50 text-navy-800 font-semibold" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          {primaryCta ? (
            <>
              <Link href={primaryCta.href} className={buttonClasses({ size: "sm" })}>
                <primaryCta.icon className="h-4 w-4" aria-hidden="true" />
                {primaryCta.label}
              </Link>
              <Button variant="secondary" size="sm" onClick={() => void handleLogout()}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Keluar
              </Button>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonClasses({ variant: "ghost", size: "sm" })}>
                Masuk
              </Link>
              <Link href="/register" className={buttonClasses({ size: "sm" })}>
                Daftar Gratis
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu navigasi"
          aria-expanded={open}
          aria-controls="public-mobile-nav"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </div>

      {open && (
        <div id="public-mobile-nav" className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "rounded-lg px-3 py-2.5 text-sm font-medium",
                    active ? "bg-navy-50 text-navy-800 font-semibold" : "text-slate-700 hover:bg-slate-100",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
            {primaryCta ? (
              <>
                <Link
                  href={primaryCta.href}
                  onClick={() => setOpen(false)}
                  className={buttonClasses({ className: "w-full" })}
                >
                  <primaryCta.icon className="h-4 w-4" aria-hidden="true" />
                  {primaryCta.label}
                </Link>
                <Button variant="secondary" className="w-full" onClick={() => void handleLogout()}>
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Keluar
                </Button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className={buttonClasses({ variant: "secondary", className: "w-full" })}
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className={buttonClasses({ className: "w-full" })}
                >
                  Daftar Gratis
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
