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

  return (
    <nav
      aria-label="Mobile Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200/90 shadow-[0_-2px_15px_rgba(0,0,0,0.08)] h-16"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="grid grid-cols-5 h-full max-w-md mx-auto items-center">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center justify-center h-full py-1 transition-all ${
                item.isActive
                  ? "text-[#155EEF]"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Icon
                  className={`w-5 h-5 transition-transform duration-200 ${
                    item.isActive ? "stroke-[2.5] scale-105" : "stroke-[1.8]"
                  }`}
                />
                {item.badge && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2 w-4 h-4 rounded-full bg-[#155EEF] text-white text-[9px] font-black flex items-center justify-center animate-in zoom-in">
                    {item.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] mt-1 tracking-tight leading-none whitespace-nowrap transition-colors ${
                  item.isActive
                    ? "font-bold text-[#155EEF]"
                    : "font-medium text-slate-500"
                }`}
              >
                {item.name}
              </span>
              <div className="h-1.5 flex items-center justify-center mt-1">
                {item.isActive ? (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#155EEF]" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-transparent" />
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
