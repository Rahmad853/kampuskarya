"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Briefcase, Check, ExternalLink, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ROLE_LABEL } from "@/lib/constants";
import { cn, formatRelative, isSafeInternalPath } from "@/lib/utils";
import { listNotifications, markAllNotificationsRead, markNotificationRead } from "@/services/notification.service";
import type { AppNotification } from "@/types";
import { Avatar } from "@/components/ui/StateViews";
import { DemoBanner } from "@/components/ui/Notices";

export interface NavLinkItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

export function DashboardShell({
  navItems,
  children,
}: {
  navItems: NavLinkItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  const loadNotifs = useCallback(async () => {
    if (!user) return;
    try {
      setNotifications(await listNotifications(user));
    } catch {
      /* abaikan error polling ringan */
    }
  }, [user]);

  useEffect(() => {
    void loadNotifs();
  }, [loadNotifs, pathname]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleOpenNotif = async (n: AppNotification) => {
    if (user && !n.read) {
      await markNotificationRead(user, n.id);
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    }
    setNotifOpen(false);
    if (n.link && isSafeInternalPath(n.link)) router.push(n.link);
  };

  const handleReadAll = async () => {
    if (!user) return;
    await markAllNotificationsRead(user);
    setNotifications((prev) => prev.map((x) => ({ ...x, read: true })));
  };

  const handleLogout = async () => {
    await signOut();
    router.push("/login");
  };

  const renderNav = (onSelect?: () => void) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Navigasi dashboard">
      {navItems.map((item) => {
        const isRoot = item.href.split("/").length === 3;
        const active = isRoot ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onSelect}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-navy-800 text-white font-semibold"
                : "text-slate-700 hover:bg-slate-100 hover:text-slate-900",
            )}
          >
            <span className={cn("shrink-0", active ? "text-white" : "text-slate-500")}>{item.icon}</span>
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <DemoBanner />
      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
          <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-800 text-white">
                <Briefcase className="h-4 w-4" />
              </div>
              <div>
                <span className="block text-sm font-extrabold text-navy-900">KampusKarya</span>
                <span className="block text-[11px] font-medium text-slate-500">
                  Dashboard {user ? ROLE_LABEL[user.role] : ""}
                </span>
              </div>
            </Link>
          </div>

          {renderNav()}

          <div className="border-t border-slate-100 p-3 space-y-1">
            <Link
              href="/katalog"
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <ExternalLink className="h-4 w-4" />
              Lihat Katalog Publik
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              Keluar Akun
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-50 flex bg-slate-950/50 lg:hidden"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSidebarOpen(false);
            }}
          >
            <aside className="flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
              <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
                <Link href="/" className="flex items-center gap-2" onClick={() => setSidebarOpen(false)}>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy-800 text-white">
                    <Briefcase className="h-4 w-4" />
                  </div>
                  <span className="text-sm font-extrabold text-navy-900">KampusKarya</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Tutup menu"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderNav(() => setSidebarOpen(false))}
              <div className="border-t border-slate-100 p-3 space-y-1">
                <Link
                  href="/katalog"
                  onClick={() => setSidebarOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                >
                  <ExternalLink className="h-4 w-4" />
                  Lihat Katalog Publik
                </Link>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  <LogOut className="h-4 w-4" />
                  Keluar Akun
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Buka menu navigasi"
                aria-expanded={sidebarOpen}
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <span className="text-sm font-semibold text-slate-800">
                {user ? `Panel ${ROLE_LABEL[user.role]}` : "Dashboard"}
              </span>
            </div>

            <div className="flex items-center gap-3">
              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label={
                    unreadCount > 0
                      ? `Notifikasi, ${unreadCount > 9 ? "9+" : unreadCount} belum dibaca`
                      : "Notifikasi"
                  }
                  aria-expanded={notifOpen}
                  className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                >
                  <Bell className="h-5 w-5" aria-hidden="true" />
                  {unreadCount > 0 && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white"
                    >
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl border border-slate-200 bg-white shadow-xl z-50">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <span className="text-sm font-semibold text-slate-900">Notifikasi</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={() => void handleReadAll()}
                          className="inline-flex items-center gap-1 text-xs font-medium text-navy-700 hover:underline"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Tandai semua dibaca
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-8 text-center text-xs text-slate-500">Belum ada notifikasi.</p>
                      ) : (
                        notifications.slice(0, 12).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => void handleOpenNotif(n)}
                            className={cn(
                              "block w-full px-4 py-3 text-left transition-colors hover:bg-slate-50",
                              !n.read && "bg-navy-50/50",
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                              {!n.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-navy-700" />}
                            </div>
                            <p className="mt-0.5 text-xs text-slate-600 line-clamp-2">{n.message}</p>
                            <p className="mt-1 text-[11px] text-slate-600">{formatRelative(n.createdAt)}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {user && (
                <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3">
                  <Avatar name={user.displayName} src={user.photoURL} size="sm" />
                  <div className="hidden text-left sm:block">
                    <p className="max-w-[160px] truncate text-xs font-semibold text-slate-900">{user.displayName}</p>
                    <p className="text-[11px] text-slate-500">{ROLE_LABEL[user.role]}</p>
                  </div>
                </div>
              )}
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>
    </div>
  );
}
