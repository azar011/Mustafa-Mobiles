"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  CalendarCheck,
  Wrench,
  Truck,
  MapPin,
  ShoppingBag,
  Smartphone,
  Boxes,
  CreditCard,
  Users,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
  ExternalLink,
  Layers,
} from "lucide-react";
import "@/components/admin/admin.css";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");

  useEffect(() => {
    if (pathname === "/admin/login") return;

    fetch("/api/auth/admin/me")
      .then((res) => {
        if (!res.ok) {
          router.push("/admin/login");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data?.admin) setAdmin(data.admin);
      })
      .catch(() => {
        router.push("/admin/login");
      });
  }, [pathname, router]);

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    await fetch("/api/auth/admin/logout", { method: "POST" });
    router.push("/admin/login");
  };

  // Owner sidebar: the 4-step job flow first, then everything else
  const navItems = [
    { name: "Overview", href: "/admin", icon: LayoutDashboard },
    { name: "1. Service Orders", href: "/admin/bookings", icon: CalendarCheck },
    { name: "2. Pickup Dispatch", href: "/admin/pickup", icon: Truck },
    { name: "3. Service & Repairs", href: "/admin/repairs", icon: Wrench },
    { name: "4. Return Delivery", href: "/admin/delivery", icon: MapPin },
    { name: "Repair Services", href: "/admin/services", icon: Layers },
    { name: "Product Orders", href: "/admin/orders", icon: ShoppingBag },
    { name: "Products", href: "/admin/products", icon: Smartphone },
    { name: "Inventory", href: "/admin/inventory", icon: Boxes },
    { name: "Payments", href: "/admin/payments", icon: CreditCard },
    { name: "Customers", href: "/admin/customers", icon: Users },
    { name: "Reports", href: "/admin/reports", icon: BarChart3 },
    { name: "Settings", href: "/admin/settings", icon: Settings },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (globalSearch.trim()) {
      router.push(`/admin/bookings?search=${encodeURIComponent(globalSearch.trim())}`);
    }
  };

  const isActiveHref = (href: string) => pathname === href || (href !== "/admin" && pathname.startsWith(href));

  const navList = (onPick?: () => void) =>
    navItems.map((item) => (
      <Link
        key={item.href}
        href={item.href}
        onClick={onPick}
        aria-current={isActiveHref(item.href) ? "page" : undefined}
        className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors ${
          isActiveHref(item.href) ? "bg-primary text-white" : "text-navy-700 hover:bg-slate-100 hover:text-navy-900"
        }`}
      >
        <item.icon className="h-4 w-4 shrink-0" />
        <span className="flex-1 truncate">{item.name}</span>
      </Link>
    ));

  const brand = (
    <div className="flex min-w-0 items-center gap-2.5">
      <img src="/logo-admin.jpg" alt="Mustafa Mobiles Group" className="h-9 w-9 shrink-0 rounded-full object-cover" />
      <div className="min-w-0">
        <p className="truncate font-display text-sm font-extrabold text-navy-900">Mustafa Mobiles</p>
        <p className="truncate text-xs text-slate-600">{admin?.user?.name || "Master Admin"}</p>
      </div>
    </div>
  );

  const bottomNavItems = [
    { name: "Orders", href: "/admin/bookings", icon: CalendarCheck },
    { name: "Pickup", href: "/admin/pickup", icon: Truck },
    { name: "Repair", href: "/admin/repairs", icon: Wrench },
    { name: "Deliver", href: "/admin/delivery", icon: MapPin },
  ];
  const stageIdx = bottomNavItems.findIndex((item) => pathname.startsWith(item.href));
  const activeIdx = sidebarOpen || stageIdx === -1 ? 4 : stageIdx;

  return (
    <div className="admin-root flex min-h-screen bg-white font-sans text-navy-900">
      {/* Sidebar for Desktop */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-50 lg:flex">
        <div className="flex h-16 items-center border-b border-slate-200 px-4">{brand}</div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-3">{navList()}</nav>
        <div className="space-y-0.5 border-t border-slate-200 p-3">
          <Link href="/" target="_blank" className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-navy-700 hover:bg-slate-100">
            <ExternalLink className="h-4 w-4" />
            Customer website
          </Link>
          <button type="button" onClick={handleLogout} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-semibold text-red-700 hover:bg-red-50">
            <LogOut className="h-4 w-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-navy-900 hover:bg-slate-100 lg:hidden"
              aria-label="Toggle navigation drawer"
              aria-expanded={sidebarOpen}
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <div className="min-w-0 lg:hidden">{brand}</div>

            <form onSubmit={handleSearchSubmit} className="relative hidden w-72 sm:block">
              <input
                type="search"
                aria-label="Search bookings"
                placeholder="Booking ID, customer, model"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                className="h-11 w-full rounded-full border border-slate-300 bg-white pl-10 pr-3 text-sm text-navy-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-500" />
            </form>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <p className="hidden text-sm text-slate-600 xl:block">Trichy Shop Hub • 20 KM Doorstep Active</p>
            <Link href="/admin/repairs" aria-label="Workbench" className="adm-btn adm-btn-primary max-sm:w-11 max-sm:px-0">
              <Wrench className="h-4 w-4" />
              <span className="hidden sm:inline">Workbench</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout from Admin"
              title="Logout from Admin"
              className="hidden h-11 w-11 items-center justify-center rounded-full text-slate-600 hover:bg-red-50 hover:text-red-700 sm:flex"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {sidebarOpen && (
          <div className="adm-overlay-fade fixed inset-0 z-50 flex bg-navy-950/60 lg:hidden" onClick={() => setSidebarOpen(false)}>
            <div className="adm-drawer flex h-full w-72 max-w-[85vw] flex-col bg-white p-3" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-3">
                {brand}
                <button type="button" aria-label="Close menu" onClick={() => setSidebarOpen(false)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-0.5 overflow-y-auto py-3">{navList(() => setSidebarOpen(false))}</nav>
              <Link href="/" target="_blank" className="flex min-h-11 items-center gap-3 px-3 text-sm font-semibold text-navy-700">
                <ExternalLink className="h-4 w-4" />
                Customer website
              </Link>
              <button type="button" onClick={handleLogout} className="adm-btn adm-btn-danger w-full">
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-28 sm:p-6 lg:p-8 lg:pb-8">{children}</main>

        {/* Mobile bottom bar: the 4 job stages + menu */}
        <nav
          aria-label="Admin Mobile Navigation"
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white lg:hidden"
          style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
        >
          <div className="relative mx-auto grid h-16 max-w-md grid-cols-5">
            <span
              aria-hidden
              className="pointer-events-none absolute left-0 top-0 flex w-1/5 justify-center transition-transform duration-300 ease-out"
              style={{ transform: `translateX(${activeIdx * 100}%)` }}
            >
              <span className="h-[3px] w-10 rounded-full bg-primary" />
            </span>
            {bottomNavItems.map((item, idx) => (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                aria-current={idx === activeIdx ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-xs ${idx === activeIdx ? "font-bold text-primary" : "font-medium text-slate-600"}`}
              >
                <item.icon className="h-5 w-5" />
                {item.name}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              className={`flex flex-col items-center justify-center gap-1 text-xs ${activeIdx === 4 ? "font-bold text-primary" : "font-medium text-slate-600"}`}
            >
              <Menu className="h-5 w-5" />
              Menu
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
