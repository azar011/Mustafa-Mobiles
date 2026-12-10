"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import {
  Wrench,
  ShoppingBag,
  User,
  Menu,
  X,
  Search,
  ChevronRight,
  Shield,
  Smartphone,
  MapPin,
  Clock,
  Phone,
} from "lucide-react";

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { totalItems } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [customer, setCustomer] = useState<any>(null);

  useEffect(() => {
    const syncCustomer = () => {
      fetch("/api/auth/customer/me")
        .then((res) => res.json())
        .then((data) => {
          setCustomer(data?.customer || null);
        })
        .catch(() => setCustomer(null));
    };
    syncCustomer();
    window.addEventListener("mm-auth-changed", syncCustomer);
    return () => window.removeEventListener("mm-auth-changed", syncCustomer);
  }, [pathname]);

  const navLinks = [
    { name: "Home", href: "/" },
    { name: "Services", href: "/services" },
    { name: "Shop", href: "/shop" },
    { name: "Track Service", href: "/track" },
    { name: "Contact", href: "/contact" },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs">
      {/* Top announcement bar */}
      <div className="bg-[#101828] text-white text-[11px] sm:text-xs py-1 sm:py-1.5 px-3 sm:px-4 font-medium">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center justify-center sm:justify-start gap-1.5 sm:gap-2 w-full sm:w-auto text-center truncate">
            <span className="inline-block w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#12B76A] animate-pulse shrink-0"></span>
            <span className="font-semibold text-slate-100 truncate">
              Doorstep Pickup & Delivery Within 20 KM
            </span>
            <span className="hidden sm:inline text-slate-500">•</span>
            <span className="hidden sm:inline text-slate-300">
              Tiruchirappalli Hub
            </span>
          </div>
          <div className="hidden md:flex items-center gap-4 text-slate-300 text-[11px]">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#155EEF]" /> Mon - Sat: 9:30 AM - 10:00 PM
            </span>
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#F79009]" /> Subramaniyapuram, Trichy
            </span>
          </div>
        </div>
      </div>

      {/* Main navigation container */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18">
          {/* Left: Mustafa Mobiles Logo */}
          <Link href="/" className="flex items-center gap-2 sm:gap-3 group shrink-0 min-w-0">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-full overflow-hidden border border-slate-200/90 shadow-xs shrink-0 bg-slate-950 flex items-center justify-center group-hover:scale-105 transition-transform">
              <img
                src="/logo-website.jpg"
                alt="Mustafa Mobiles Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1 leading-none">
                <span className="text-[14px] sm:text-xl font-black tracking-tight text-[#101828]">
                  MUSTAFA
                </span>
                <span className="text-[14px] sm:text-xl font-black tracking-tight text-[#155EEF]">
                  MOBILES
                </span>
              </div>
              <p className="text-[8px] sm:text-[10px] font-bold uppercase tracking-wider text-[#667085] mt-0.5 truncate">
                Sales & Service
              </p>
            </div>
          </Link>

          {/* Center: Clean Nav Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== "/" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                    isActive
                      ? "text-[#155EEF] bg-[#eff4ff]"
                      : "text-[#344054] hover:text-[#101828] hover:bg-slate-50"
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>

          {/* Right: Search, Account, Cart, Book a Service Button */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Quick Call Icon on Mobile */}
            <a
              href="tel:+916380166056"
              className="sm:hidden w-8 h-8 rounded-lg border border-slate-200 text-[#344054] hover:bg-slate-50 transition-colors flex items-center justify-center shrink-0"
              aria-label="Call Shop"
              title="Call Mustafa Mobile (+91 63801 66056)"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-600" />
            </a>

            {/* Search Trigger (Desktop/Tablet) */}
            <div className="relative hidden sm:block">
              {searchOpen ? (
                <form
                  onSubmit={handleSearchSubmit}
                  className="absolute right-0 top-1/2 -translate-y-1/2 flex items-center bg-white border border-slate-300 rounded-xl shadow-lg p-1 w-64 z-50 animate-in fade-in"
                >
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search phones, repairs..."
                    autoFocus
                    className="w-full px-2.5 py-1 text-xs text-[#101828] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    className="p-1 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  className="p-2 rounded-lg text-[#667085] hover:text-[#101828] hover:bg-slate-50 transition-colors"
                  aria-label="Search"
                  title="Search products and services"
                >
                  <Search className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Customer Account Button (Desktop/Tablet) */}
            <Link
              href="/account"
              className="hidden sm:flex p-2 sm:px-3 sm:py-2 rounded-lg border border-slate-200 text-[#344054] hover:text-[#101828] hover:bg-slate-50 text-xs font-semibold transition-colors items-center gap-1.5"
              title="Customer Account"
              aria-label="Account"
            >
              <User className="w-4 h-4 text-[#155EEF]" />
              <span>{customer ? customer.name.split(" ")[0] : "Account"}</span>
            </Link>

            {/* Shopping Cart */}
            <Link
              href="/cart"
              className="relative w-8 h-8 sm:w-auto sm:h-auto p-1.5 sm:p-2 rounded-lg border border-slate-200 text-[#344054] hover:bg-slate-50 hover:text-[#101828] transition-colors flex items-center justify-center shrink-0"
              aria-label="Shopping Cart"
            >
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 sm:-top-1.5 sm:-right-1.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#155EEF] text-white text-[9px] sm:text-[10px] font-black flex items-center justify-center animate-in zoom-in">
                  {totalItems}
                </span>
              )}
            </Link>

            {/* Book a Service Primary Blue Button */}
            <Link
              href="/book-service"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs shadow-sm transition-all active:scale-95"
            >
              <Wrench className="w-3.5 h-3.5 text-white" />
              <span>Book a Service</span>
            </Link>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden w-8 h-8 sm:w-auto sm:h-auto p-1.5 sm:p-2 rounded-lg border border-slate-200 text-[#344054] hover:bg-slate-50 transition-colors flex items-center justify-center shrink-0"
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4 sm:w-5 sm:h-5" /> : <Menu className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-3 shadow-xl animate-in slide-in-from-top duration-200">
          {/* User Status in Mobile Drawer */}
          {customer && (
            <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#155EEF] text-white flex items-center justify-center font-bold text-xs">
                  {customer.name?.charAt(0) || "U"}
                </div>
                <div>
                  <span className="font-bold text-[#101828] block">{customer.name}</span>
                  <span className="text-[10px] text-[#667085]">{customer.phone}</span>
                </div>
              </div>
              <Link
                href="/account"
                onClick={() => setMobileMenuOpen(false)}
                className="text-[11px] font-bold text-[#155EEF] hover:underline"
              >
                Dashboard →
              </Link>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pb-2 border-b border-slate-100">
            <Link
              href="/book-service"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#155EEF] text-white font-bold text-xs shadow-sm active:scale-95 transition-transform"
            >
              <Wrench className="w-3.5 h-3.5" />
              Book a Service
            </Link>
            <Link
              href="/track"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#101828] text-white font-bold text-xs shadow-sm active:scale-95 transition-transform"
            >
              <Search className="w-3.5 h-3.5 text-[#12B76A]" />
              Track Status
            </Link>
          </div>

          {/* Featured Track Card in Mobile Top Sidebar */}
          <Link
            href="/track"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between p-3 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50/70 border border-blue-200/80 text-[#155EEF] font-bold text-xs shadow-xs hover:border-blue-400 transition-all group"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#155EEF] text-white flex items-center justify-center shadow-xs">
                <Search className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-black text-[#101828] block">Track Repair & Orders</span>
                <span className="text-[10px] text-[#667085] font-medium">Check real-time pickup & repair progress</span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[#155EEF] group-hover:translate-x-0.5 transition-transform" />
          </Link>

          <nav className="space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold text-[#344054] hover:bg-slate-50"
              >
                <span>{link.name}</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </Link>
            ))}
            <Link
              href="/account"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold text-[#344054] hover:bg-slate-50"
            >
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-[#155EEF]" />
                <span>My Account & Orders</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </Link>
            <Link
              href="/admin/login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold text-[#667085] hover:bg-slate-50"
            >
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-slate-400" />
                <span>Admin Login</span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
