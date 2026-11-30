"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { FloatingContact } from "./FloatingContact";
import { MobileBottomNav } from "./MobileBottomNav";
import { CustomerChatWidget } from "./CustomerChatWidget";

export function ClientShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) {
    return <main className="min-h-screen bg-slate-900">{children}</main>;
  }

  return (
    <div className="flex flex-col min-h-screen bg-surface pb-20 lg:pb-0">
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <FloatingContact />
      <CustomerChatWidget />
      <MobileBottomNav />
    </div>
  );
}
