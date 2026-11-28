"use client";

import React from "react";
import { MessageCircle } from "lucide-react";

export function FloatingContact() {
  return (
    <a
      href="https://wa.me/916380166056?text=Hello%20Mustafa%20Mobiles,%20I%20need%20assistance%20with%20my%20mobile%20device%20repair%20/%20purchase."
      target="_blank"
      rel="noreferrer"
      className="fixed bottom-20 right-4 sm:bottom-20 sm:right-6 z-30 flex items-center gap-2 px-3.5 py-2.5 sm:px-4 sm:py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-xl shadow-emerald-600/30 font-bold text-xs sm:text-sm transition-all hover:scale-105 active:scale-95 group"
      aria-label="WhatsApp Mustafa Mobiles"
      title="Chat with Technician on WhatsApp"
    >
      <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
      <span className="hidden sm:inline">WhatsApp Us</span>
    </a>
  );
}
