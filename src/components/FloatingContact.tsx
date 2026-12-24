"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  X,
  ExternalLink,
  UserCheck,
  Wrench,
  LogIn,
  ChevronRight,
  Clock,
  Truck,
  FileText,
  Sparkles,
} from "lucide-react";
import { WhatsAppIcon } from "./WhatsAppIcon";
import {
  DEFAULT_WHATSAPP_NUMBER,
  buildWhatsAppSupportUrl,
} from "@/lib/whatsapp";

const QUICK_TOPICS = [
  {
    label: "Repair Status",
    message: "What is the current status of my repair?",
    icon: Clock,
  },
  {
    label: "Pickup / Delivery",
    message: "When will pickup or delivery arrive?",
    icon: Truck,
  },
  {
    label: "Quotation / Price",
    message: "I have a question about repair quotation / pricing.",
    icon: FileText,
  },
  {
    label: "New Service",
    message: "I need help with a new mobile repair / service inquiry.",
    icon: Sparkles,
  },
];

export function FloatingContact() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState(DEFAULT_WHATSAPP_NUMBER);
  const [customer, setCustomer] = useState<any>(null);
  const [selectedRef, setSelectedRef] = useState("GENERAL");
  const [question, setQuestion] = useState("");

  useEffect(() => {
    if (pathname?.startsWith("/admin")) return;

    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data?.settings?.whatsappNumber) {
          setWhatsappNumber(data.settings.whatsappNumber);
        }
      })
      .catch(() => {});
  }, [pathname]);

  useEffect(() => {
    if (pathname?.startsWith("/admin")) return;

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

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    // Lock background scroll on mobile/tablet while bottom sheet is open
    const isMobileViewport = window.innerWidth < 1024;
    const prevOverflow = document.body.style.overflow;
    if (isMobileViewport) {
      document.body.style.overflow = "hidden";
    }

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (isMobileViewport) {
        document.body.style.overflow = prevOverflow;
      }
    };
  }, [isOpen]);

  if (pathname?.startsWith("/admin")) return null;

  const bookings: any[] = customer?.serviceBookings || [];
  const orders: any[] = customer?.productOrders || [];

  const selectedBooking = bookings.find((b) => `BOOKING:${b.id}` === selectedRef);
  const selectedOrder = orders.find((o) => `ORDER:${o.id}` === selectedRef);

  const whatsappUrl = buildWhatsAppSupportUrl({
    whatsappNumber,
    customerName: customer?.name,
    customerPhone: customer?.phone,
    bookingNumber: selectedBooking?.bookingNumber,
    deviceLabel: selectedBooking
      ? `${selectedBooking.brand} ${selectedBooking.model}`
      : null,
    bookingStatus: selectedBooking?.status,
    orderNumber: selectedOrder?.orderNumber,
    message: question,
  });

  return (
    <>
      {/* Backdrop: sits above MobileBottomNav (z-50) at z-[60] */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-[60] bg-slate-950/55 backdrop-blur-[2px] lg:bg-transparent lg:backdrop-blur-none"
          aria-hidden="true"
        />
      )}

      {/* Support Drawer: Full-width mobile/tablet bottom sheet (z-[60]), desktop floating card */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="WhatsApp Support"
          className="fixed inset-x-0 bottom-0 lg:inset-x-auto lg:bottom-22 lg:right-6 z-[60] w-full lg:w-[380px] max-h-[88dvh] lg:max-h-[80vh] bg-white rounded-t-3xl lg:rounded-3xl shadow-2xl border border-slate-200/90 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200 font-sans"
        >
          {/* Mobile Drag Handle */}
          <div className="lg:hidden bg-[#101828] pt-2.5 pb-1 flex justify-center shrink-0">
            <span className="w-11 h-1 rounded-full bg-slate-600" />
          </div>

          {/* Sleek Branded Header */}
          <div className="px-4 py-3.5 lg:px-5 lg:py-4 bg-[#101828] text-white flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="relative w-10 h-10 rounded-2xl bg-[#25D366] text-white flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
                <WhatsAppIcon className="w-5 h-5" />
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-[#101828]" />
              </div>
              <div>
                <h4 className="font-bold text-sm text-white leading-tight">
                  WhatsApp Support
                </h4>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Mustafa Mobiles • Instant reply
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center transition-colors"
              aria-label="Close WhatsApp support"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="p-4 lg:p-5 space-y-3.5 bg-[#f8fafc] overflow-y-auto overscroll-contain flex-1 text-xs">
            {/* Customer Status */}
            {customer ? (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-white border border-emerald-200 shadow-2xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-[#101828] truncate">
                      {customer.name}
                    </p>
                    <p className="font-mono text-[11px] text-emerald-700">
                      +91 {customer.phone}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full shrink-0">
                  Verified
                </span>
              </div>
            ) : (
              <Link
                href="/account"
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-between gap-2 px-3.5 py-3 rounded-2xl bg-white border border-slate-200 hover:border-[#155EEF]/40 transition-colors group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-slate-100 text-[#101828] flex items-center justify-center shrink-0">
                    <LogIn className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-[#101828]">
                      Have a service booking?
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Sign in to attach booking details
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#155EEF] shrink-0" />
              </Link>
            )}

            {/* Booking / Order Selector */}
            {customer && (bookings.length > 0 || orders.length > 0) && (
              <div className="space-y-1.5">
                <label htmlFor="floatingcontact-related-service--order" className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                  <Wrench className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Related Service / Order</span>
                </label>
                <select id="floatingcontact-related-service--order"
                  value={selectedRef}
                  onChange={(e) => setSelectedRef(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm lg:text-xs text-[#101828] font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="GENERAL">General / New Service Question</option>
                  {bookings.map((b) => (
                    <option key={b.id} value={`BOOKING:${b.id}`}>
                      {b.bookingNumber} • {b.brand} {b.model}
                    </option>
                  ))}
                  {orders.map((o) => (
                    <option key={o.id} value={`ORDER:${o.id}`}>
                      Order {o.orderNumber}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Quick Service Topics Grid */}
            <div className="space-y-2">
              <p className="text-[11px] font-bold text-slate-600">
                Choose a quick topic
              </p>
              <div className="grid grid-cols-2 gap-2">
                {QUICK_TOPICS.map((topic) => {
                  const Icon = topic.icon;
                  const isActive = question === topic.message;
                  return (
                    <button
                      key={topic.label}
                      type="button"
                      onClick={() => setQuestion(topic.message)}
                      className={`px-3 py-2.5 rounded-xl border text-[11px] font-semibold text-left flex items-center gap-2 transition-all active:scale-[0.98] ${
                        isActive
                          ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                          : "bg-white border-slate-200 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/60"
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? "text-emerald-100" : "text-emerald-600"
                        }`}
                      />
                      <span className="truncate">{topic.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Message Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="floatingcontact-your-message" className="text-[11px] font-bold text-slate-600">
                  Your message
                </label>
                {question && (
                  <button
                    type="button"
                    onClick={() => setQuestion("")}
                    className="text-[11px] font-semibold text-slate-400 hover:text-slate-600"
                  >
                    Clear
                  </button>
                )}
              </div>
              <textarea id="floatingcontact-your-message"
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about repair status, pickup, pricing, or orders..."
                className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-200 bg-white text-sm lg:text-xs text-[#101828] focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
              />
            </div>
          </div>

          {/* Sticky Footer CTA */}
          <div className="p-4 pt-3 bg-white border-t border-slate-100 shrink-0 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsOpen(false)}
              className="w-full py-3.5 lg:py-3 px-4 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white font-bold text-sm lg:text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition-all active:scale-[0.98]"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>Chat on WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-90" />
            </a>
          </div>
        </div>
      )}

      {/* Floating Launcher: Clears MobileBottomNav + elevated Account icon on < lg */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`${pathname.startsWith("/shop/") || pathname === "/cart" ? "max-lg:!bottom-40" : ""} fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] right-4 lg:bottom-6 lg:right-6 z-40 flex items-center justify-center lg:gap-2.5 w-12 h-12 lg:w-auto lg:h-auto lg:pl-2 lg:pr-4 lg:py-2 rounded-full bg-[#25D366] lg:bg-[#101828] hover:bg-[#1EB958] lg:hover:bg-slate-900 text-white shadow-xl shadow-emerald-600/30 lg:shadow-slate-900/25 ring-2 ring-white lg:ring-0 lg:border lg:border-slate-700/80 transition-all duration-200 hover:scale-105 active:scale-95`}
        aria-label="WhatsApp Support"
        title="WhatsApp Support"
      >
        <span className="lg:w-8 lg:h-8 rounded-full lg:bg-[#25D366] flex items-center justify-center shrink-0">
          {isOpen ? (
            <X className="w-5 h-5 lg:w-4 lg:h-4" />
          ) : (
            <WhatsAppIcon className="w-6 h-6 lg:w-4 lg:h-4" />
          )}
        </span>
        <span className="hidden lg:inline font-bold text-xs tracking-tight">
          WhatsApp
        </span>
      </button>
    </>
  );
}
