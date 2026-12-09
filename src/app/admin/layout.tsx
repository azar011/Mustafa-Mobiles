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
  Shield,
  Layers,
  MessageSquare,
} from "lucide-react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [admin, setAdmin] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [chatUnread, setChatUnread] = useState(0);

  useEffect(() => {
    if (pathname === "/admin/login") return;
    const fetchUnread = () => {
      fetch("/api/chat/conversations")
        .then((r) => r.json())
        .then((d) => {
          if (d.totalUnread !== undefined) setChatUnread(d.totalUnread);
        })
        .catch(() => {});
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 10000);
    return () => clearInterval(interval);
  }, [pathname]);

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

  // Exactly requested owner-operated sidebar navigation with 4-step workflow
  const navItems = [
    { name: "Overview", href: "/admin", icon: LayoutDashboard },
    { name: "1. Service Orders", href: "/admin/bookings", icon: CalendarCheck, badge: "Step 1" },
    { name: "2. Pickup Dispatch", href: "/admin/pickup", icon: Truck, badge: "Step 2" },
    { name: "3. Service & Repairs", href: "/admin/repairs", icon: Wrench, badge: "Step 3" },
    { name: "4. Return Delivery", href: "/admin/delivery", icon: MapPin, badge: "Step 4" },
    {
      name: "Customer Chat",
      href: "/admin/chat",
      icon: MessageSquare,
      badge: chatUnread > 0 ? `${chatUnread} new` : "Live",
    },
    { name: "Repair Services", href: "/admin/services", icon: Layers, badge: "Catalog" },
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

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#101828] flex font-sans">
      {/* Sidebar for Desktop */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-slate-200/90 shrink-0 shadow-xs sticky top-0 h-screen">
        {/* Brand */}
        <div className="h-16 px-4 flex items-center gap-3 border-b border-slate-100">
          <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-200/90 shadow-xs shrink-0 bg-slate-950 flex items-center justify-center">
            <img
              src="/logo-admin.jpg"
              alt="Mustafa Mobiles Group"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <span className="font-black text-sm tracking-tight text-[#101828] block truncate">
              MUSTAFA MOBILES
            </span>
            <p className="text-[10px] text-[#155EEF] font-bold uppercase tracking-wider">
              Group Management
            </p>
          </div>
        </div>

        {/* Owner Profile Banner */}
        <div className="p-3.5 mx-3 mt-3 bg-[#eff4ff] border border-[#d1e0ff] rounded-2xl flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-[#155EEF] text-white flex items-center justify-center font-black text-xs">
            MM
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-[#101828] truncate">
              {admin?.user?.name || "Master Admin"}
            </p>
            <p className="text-[10px] text-[#155EEF] font-semibold">Technician & Owner</p>
          </div>
          <span className="w-2 h-2 rounded-full bg-[#12B76A] animate-pulse"></span>
        </div>

        {/* Sidebar Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1 text-xs">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/admin" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold transition-all ${
                  isActive
                    ? "bg-[#155EEF] text-white shadow-sm"
                    : "text-[#344054] hover:text-[#101828] hover:bg-slate-50"
                }`}
              >
                <item.icon className="w-4 h-4 shrink-0" />
                <span className="truncate flex-1">{item.name}</span>
                {item.badge && (
                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${
                      isActive ? "bg-white/20 text-white" : "bg-[#eff4ff] text-[#155EEF]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Actions */}
        <div className="p-3 border-t border-slate-100 space-y-1">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#344054] hover:bg-slate-50 transition-colors"
          >
            <span className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5 text-[#155EEF]" />
              Customer Website
            </span>
            <span className="text-[10px] text-slate-400">↗</span>
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-xl text-[#344054] hover:bg-slate-100"
              aria-label="Toggle navigation drawer"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            {/* Mobile Admin Logo */}
            <div className="lg:hidden flex items-center gap-2">
              <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 shadow-xs shrink-0 bg-slate-950 flex items-center justify-center">
                <img
                  src="/logo-admin.jpg"
                  alt="Mustafa Mobiles Group"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="font-black text-xs text-[#101828] tracking-tight">MUSTAFA MOBILES</span>
            </div>

            {/* Global Search Bar */}
            <form onSubmit={handleSearchSubmit} className="relative hidden sm:block w-72">
              <input
                type="text"
                placeholder="Search booking ID, customer, model..."
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-[#101828]"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            </form>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-full bg-[#f8fafc] border border-slate-200 text-[11px] text-[#344054] font-medium">
              <span className="w-2 h-2 rounded-full bg-[#12B76A]"></span>
              <span>Trichy Shop Hub • 20 KM Doorstep Active</span>
            </div>

            <Link
              href="/admin/repairs"
              className="px-3 py-1.5 rounded-lg bg-[#155EEF] hover:bg-[#0040C1] text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-colors"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Workbench</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
              title="Logout from Admin"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {sidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex">
            <div className="w-64 bg-white h-full shadow-2xl flex flex-col p-4 animate-in slide-in-from-left duration-200">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-slate-200 shadow-xs shrink-0 bg-slate-950 flex items-center justify-center">
                    <img
                      src="/logo-admin.jpg"
                      alt="Mustafa Mobiles Group"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="font-black text-xs text-[#101828]">MUSTAFA MOBILES</span>
                </div>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto py-3 space-y-1 text-xs">
                {navItems.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/admin" && pathname.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-semibold ${
                        isActive
                          ? "bg-[#155EEF] text-white shadow-xs"
                          : "text-[#344054] hover:bg-slate-50"
                      }`}
                    >
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span className="flex-1">{item.name}</span>
                      {item.badge && (
                        <span
                          className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${
                            isActive ? "bg-white/20 text-white" : "bg-[#eff4ff] text-[#155EEF]"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>

              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-50 text-red-600 font-bold text-xs"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-28 lg:pb-8">
          {children}
        </main>

        {/* MOBILE BOTTOM NAVIGATION BAR (Thumb-friendly 4-Stage + Menu with smooth gliding circular animation) */}
        {(() => {
          const isOrders = pathname.startsWith("/admin/bookings");
          const isPickup = pathname.startsWith("/admin/pickup");
          const isRepairs = pathname.startsWith("/admin/repairs");
          const isDelivery = pathname.startsWith("/admin/delivery");
          const isMenu = sidebarOpen || (!isOrders && !isPickup && !isRepairs && !isDelivery);

          const bottomNavItems = [
            {
              name: "Orders",
              href: "/admin/bookings",
              icon: CalendarCheck,
              isActive: isOrders && !sidebarOpen,
            },
            {
              name: "Pickup",
              href: "/admin/pickup",
              icon: Truck,
              isActive: isPickup && !sidebarOpen,
            },
            {
              name: "Repair",
              href: "/admin/repairs",
              icon: Wrench,
              isActive: isRepairs && !sidebarOpen,
            },
            {
              name: "Deliver",
              href: "/admin/delivery",
              icon: MapPin,
              isActive: isDelivery && !sidebarOpen,
            },
            {
              name: "Menu",
              onClick: () => setSidebarOpen((prev) => !prev),
              icon: Menu,
              isActive: isMenu,
            },
          ];

          const activeIdx = bottomNavItems.findIndex((item) => item.isActive);

          return (
            <nav
              aria-label="Admin Mobile Navigation"
              className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200/90 shadow-[0_-4px_25px_rgba(0,0,0,0.06)] h-16"
              style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
            >
              <div className="relative grid grid-cols-5 h-full max-w-md mx-auto items-start px-1">
                {/* Animated Active Circular Indicator (Glides smoothly between items with spring easing) */}
                {activeIdx !== -1 && (
                  <div
                    className="absolute top-0 pointer-events-none transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] flex items-center justify-center"
                    style={{
                      left: `${activeIdx * 20}%`,
                      width: "20%",
                      height: "44px",
                    }}
                  >
                    <div className="w-11 h-11 rounded-full bg-[#155EEF] shadow-lg shadow-blue-500/35 ring-4 ring-white -translate-y-3.5 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]" />
                  </div>
                )}

                {bottomNavItems.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = idx === activeIdx;

                  const content = (
                    <>
                      {/* Icon Container with elevated circular position & bounce - exactly 44px x 44px matching indicator dimensions */}
                      <div
                        className={`w-11 h-11 flex items-center justify-center relative transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                          isActive
                            ? "-translate-y-3.5 text-white scale-110"
                            : "text-slate-400 group-hover:text-slate-600 scale-100"
                        }`}
                      >
                        <Icon
                          className={`w-5 h-5 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                            isActive ? "stroke-[2.5]" : "stroke-[1.8]"
                          }`}
                        />
                      </div>

                      {/* Menu Label - tight spacing to icon, leaving generous clean white space at the bottom */}
                      <span
                        className={`text-[10px] tracking-tight leading-none whitespace-nowrap -mt-0.5 transition-all duration-300 ${
                          isActive
                            ? "font-bold text-[#155EEF] scale-105"
                            : "font-medium text-slate-400 group-hover:text-slate-600 scale-100"
                        }`}
                      >
                        {item.name}
                      </span>
                    </>
                  );

                  if (item.href) {
                    return (
                      <Link
                        key={item.name}
                        href={item.href}
                        onClick={() => {
                          if (sidebarOpen) setSidebarOpen(false);
                        }}
                        className="relative z-10 flex flex-col items-center justify-start h-full pt-0 group select-none"
                      >
                        {content}
                      </Link>
                    );
                  }

                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={item.onClick}
                      className="relative z-10 flex flex-col items-center justify-start h-full pt-0 group select-none cursor-pointer w-full"
                    >
                      {content}
                    </button>
                  );
                })}
              </div>
            </nav>
          );
        })()}
      </div>
    </div>
  );
}
