import React from "react";
import Link from "next/link";
import {
  Smartphone,
  MapPin,
  Phone,
  Mail,
  Clock,
  ShieldCheck,
  Truck,
  RotateCcw,
  ExternalLink,
} from "lucide-react";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function Footer() {
  return (
    <footer className="bg-[#101828] text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-slate-800/80">
          {/* Col 1: Brand Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full overflow-hidden border border-slate-700/80 shadow-md shrink-0 bg-slate-950 flex items-center justify-center">
                <img
                  src="/logo-website.jpg"
                  alt="Mustafa Mobiles"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <span className="text-xl font-black text-white tracking-tight">MUSTAFA MOBILES</span>
                <p className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase">
                  Sales & Service Partner
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Your trusted partner for expert smartphone repairs, screen and battery replacement, convenient doorstep pickup within 20 KM, and quality smartphones & mobile accessories.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href="https://wa.me/916380166056?text=Hi%20Mustafa%20Mobiles,%20I%20need%20a%20repair%20quote"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#12B76A]/20 text-[#12B76A] border border-[#12B76A]/30 text-xs font-semibold hover:bg-[#12B76A]/30 transition-colors"
              >
                <WhatsAppIcon className="w-3.5 h-3.5" />
                Chat on WhatsApp
              </a>
              <Link
                href="/admin/login"
                className="px-3 py-1.5 rounded-lg bg-slate-800/80 text-slate-400 border border-slate-700 text-xs font-semibold hover:text-white hover:bg-slate-800 transition-colors"
              >
                Admin Login
              </Link>
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div className="space-y-4">
            <h4 className="text-white font-bold text-sm uppercase tracking-wider">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/book-service" className="hover:text-white transition-colors">
                  Book Doorstep Service
                </Link>
              </li>
              <li>
                <Link href="/services" className="hover:text-white transition-colors">
                  Mobile Repair Catalog
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-white transition-colors">
                  Shop Accessories & Phones
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-white transition-colors">
                  Track Service & Quotation
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-white transition-colors">
                  Customer Account
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition-colors">
                  Contact & Directions
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Service Policy */}
          <div className="space-y-4">
            <h4 className="text-white font-bold text-sm uppercase tracking-wider">
              Service Policy
            </h4>
            <div className="space-y-3 text-sm text-slate-400">
              <div className="flex items-start gap-2.5">
                <Truck className="w-5 h-5 text-[#155EEF] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-200">20 KM Doorstep Radius:</strong> Pickup and delivery available within 20 KM of our shop. Customers beyond 20 KM are welcome to visit directly.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#12B76A] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-200">6-Month Warranty:</strong> Guaranteed coverage on major original screen and battery replacements.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <RotateCcw className="w-5 h-5 text-[#F79009] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-200">Transparent Estimates:</strong> We only start repair work after you inspect and approve the quotation.
                </span>
              </div>
            </div>
          </div>

          {/* Col 4: Shop Location & Hours */}
          <div className="space-y-4">
            <h4 className="text-white font-bold text-sm uppercase tracking-wider">
              Store Location
            </h4>
            <div className="space-y-2.5 text-sm text-slate-400">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-white font-medium">Mustafa Mobiles</p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    No. 5, Maraimalai Adigal Street, Near PKM Sports, Subramaniyapuram, Sangillyandapuram, Tiruchirappalli, Tamil Nadu - 620020
                  </p>
                  <a
                    href="https://maps.app.goo.gl/b7Yb9sz7X8rMwiSX6"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[#155EEF] font-semibold hover:underline mt-1.5"
                  >
                    Get Google Maps Directions <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#12B76A] shrink-0" />
                <a href="tel:+916380166056" className="hover:text-white transition-colors text-xs font-mono font-medium">
                  +91 63801 66056
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-sky-400 shrink-0" />
                <a href="mailto:support@mustafamobile.com" className="hover:text-white transition-colors text-xs">
                  support@mustafamobile.com
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#F79009] shrink-0" />
                <span className="text-xs">Mon - Sat: 9:30 AM - 10:00 PM (Sunday Closed)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} Mustafa Mobile. All rights reserved. Prices in INR (₹).</p>
          <div className="flex items-center gap-4">
            <span className="text-slate-400">Accepted: UPI (Google Pay, PhonePe, Paytm), Debit Card, Credit Card, Net Banking</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
