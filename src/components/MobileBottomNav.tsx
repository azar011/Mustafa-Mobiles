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
      aria-label="Mobile Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200/90 shadow-[0_-4px_25px_rgba(0,0,0,0.06)] h-16"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="relative grid grid-cols-5 h-full max-w-md mx-auto items-start px-1">
        {/* Animated Active Circular Indicator (Glides smoothly between items with spring easing) */}
        {activeIndex !== -1 && (
          <div
            className="absolute top-0 pointer-events-none transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] flex items-center justify-center"
            style={{
              left: `${activeIndex * 20}%`,
              width: "20%",
              height: "44px",
            }}
          >
            <div className="w-11 h-11 rounded-full bg-[#155EEF] shadow-lg shadow-blue-500/35 ring-4 ring-white -translate-y-3.5 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]" />
          </div>
        )}

        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              className="relative z-10 flex flex-col items-center justify-start h-full pt-0 group select-none"
            >
              {/* Icon Container with elevated circular position & bounce - exactly 44px x 44px matching indicator dimensions */}
              <div
                className={`w-11 h-11 flex items-center justify-center relative transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                  item.isActive
                    ? "-translate-y-3.5 text-white scale-110"
                    : "text-slate-400 group-hover:text-slate-600 scale-100"
                }`}
              >
                <Icon
                  className={`w-5 h-5 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                    item.isActive ? "stroke-[2.5]" : "stroke-[1.8]"
                  }`}
                />
                {item.badge && item.badge > 0 && (
                  <span
                    className={`absolute top-0 right-0 w-4 h-4 rounded-full text-[9px] font-black flex items-center justify-center transition-all duration-300 ${
                      item.isActive
                        ? "bg-white text-[#155EEF] ring-2 ring-[#155EEF] shadow-xs"
                        : "bg-[#155EEF] text-white"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </div>

              {/* Menu Label - tight spacing to icon, leaving generous clean white space at the bottom */}
              <span
                className={`text-[10px] tracking-tight leading-none whitespace-nowrap -mt-0.5 transition-all duration-300 ${
                  item.isActive
                    ? "font-bold text-[#155EEF] scale-105"
                    : "font-medium text-slate-400 group-hover:text-slate-600 scale-100"
                }`}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
