"use client";

import { motion, MotionConfig } from "motion/react";
import type { AccountTab, AccountAddress, BookingSummary, OrderSummary } from "./types";

interface TabNavProps {
  activeTab: AccountTab;
  setActiveTab: (tab: AccountTab) => void;
  serviceBookings: BookingSummary[];
  productOrders: OrderSummary[];
  addresses: AccountAddress[];
}

export function TabNav({
  activeTab,
  setActiveTab,
  serviceBookings,
  productOrders,
  addresses,
}: TabNavProps) {
  const tabs: [AccountTab, string, number?][] = [
    ["BOOKINGS", "Repairs", serviceBookings.length],
    ["ORDERS", "Orders", productOrders.length],
    ["MESSAGES", "WhatsApp support"],
    ["ADDRESSES", "Addresses", addresses.length],
    ["PROFILE", "Profile"],
  ];
  return (
    <MotionConfig reducedMotion="user">
      <nav aria-label="Account sections" className="flex overflow-x-auto border-b border-slate-200">
        {tabs.map(([tab, label, count]) => (
          <button
            key={tab}
            type="button"
            aria-current={activeTab === tab ? "page" : undefined}
            onClick={() => setActiveTab(tab)}
            className={`relative min-h-12 shrink-0 whitespace-nowrap px-3 sm:px-4 font-semibold transition-colors ${
              activeTab === tab ? "text-navy-900" : "text-slate-600 hover:text-navy-900"
            }`}
          >
            {label}
            {count !== undefined && <span className="ml-1.5 tabular text-slate-600">{count}</span>}
            {activeTab === tab && (
              <motion.span layoutId="account-tab" className="absolute inset-x-0 bottom-0 h-1 bg-primary" />
            )}
          </button>
        ))}
      </nav>
    </MotionConfig>
  );
}
