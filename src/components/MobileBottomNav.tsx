"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/context/CartContext";
import {
  Home,
  Wrench,
  Search,
  User,
  ShoppingBag,
  ShoppingCart,
  CalendarCheck,
} from "lucide-react";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { totalItems } = useCart();
  const [customer, setCustomer] = useState<any>(null);

  useEffect(() => {
    fetch("/api/auth/customer/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.customer) setCustomer(data.customer);
      })
      .catch(() => {});
  }, [pathname]);

  // Don't show on admin pages
  if (pathname.startsWith("/admin")) return null;

  const navItems = [
    {
      name: "Home",
      href: "/",
      icon: Home,
      isActive: pathname === "/",
    },
    {
      name: "Services",
      href: "/services",
      icon: Wrench,
      isActive: pathname.startsWith("/services"),
    },
    {
      name: "Repair",
      href: "/book-service",
      icon: CalendarCheck,
      isActive: pathname.startsWith("/book-service"),
    },
    {
      name: "Shop",
      href: "/shop",
      icon: ShoppingBag,
      isActive: pathname.startsWith("/shop"),
    },
    {
      name: totalItems > 0 ? "Cart" : "Account",
      href: totalItems > 0 ? "/cart" : "/account",
      icon: totalItems > 0 ? ShoppingCart : User,
      badge: totalItems > 0 ? totalItems : null,
      isActive: pathname.startsWith("/account") || pathname.startsWith("/cart"),
    },
  ];

  const activeIndex = navItems.findIndex((item) => item.isActive);

  return (
    <nav
      aria-label="Navigation"
      className="fixed bottom-3.5 sm:bottom-5 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] sm:w-full max-w-md z-50 bg-white/95 backdrop-blur-md rounded-full border border-slate-200/90 shadow-[0_10px_35px_-5px_rgba(0,0,0,0.12),0_2px_10px_rgba(0,0,0,0.06)] h-16 px-1.5"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="relative grid grid-cols-5 h-full items-center">
        {/* Animated Active Circular Indicator (Glides smoothly between items with spring easing) */}
        {activeIndex !== -1 && (
          <div
            className="absolute top-0 bottom-0 pointer-events-none transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] flex items-start justify-center pt-1"
            style={{
              left: `${activeIndex * 20}%`,
              width: "20%",
            }}
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#155EEF] shadow-lg shadow-blue-500/35 ring-4 ring-white -translate-y-2.5 sm:-translate-y-3 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]" />
          </div>
        )}

        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              className="relative z-10 flex flex-col items-center justify-between h-full py-1.5 transition-all duration-300 group select-none"
            >
              {/* Icon Container with elevated circular position & bounce */}
              <div
                className={`relative flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                  item.isActive
                    ? "-translate-y-2.5 sm:-translate-y-3 text-white scale-110"
                    : "text-slate-400 group-hover:text-slate-600 scale-100"
                }`}
                style={{ width: "40px", height: "40px" }}
              >
                <Icon
                  className={`w-5 h-5 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    item.isActive ? "stroke-[2.5]" : "stroke-[1.8]"
                  }`}
                />
                {item.badge && item.badge > 0 && (
                  <span
                    className={`absolute -top-1 -right-1.5 w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center transition-all duration-300 ${
                      item.isActive
                        ? "bg-white text-[#155EEF] ring-2 ring-[#155EEF] shadow-xs"
                        : "bg-[#155EEF] text-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </div>

              {/* Menu Label with smooth color transition */}
              <span
                className={`text-[10px] tracking-tight leading-none whitespace-nowrap transition-all duration-300 ${
                  item.isActive
                    ? "font-bold text-[#155EEF] scale-105"
                    : "font-medium text-slate-400 group-hover:text-slate-600 scale-100"
                }`}
              >
                {item.name}
              </span>

              {/* Animated Indicator Dot below active menu item */}
              <div className="h-1.5 flex items-center justify-center">
                <span
                  className={`rounded-full bg-[#155EEF] transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    item.isActive
                      ? "w-1.5 h-1.5 opacity-100 scale-100 animate-pulse"
                      : "w-1 h-1 opacity-0 scale-0"
                  }`}
                />
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
