import React from "react";

interface IconProps {
  className?: string;
}

/**
 * Google Pay (GPay) official 4-color Google "G" emblem.
 */
export function GooglePayIcon({ className = "w-8 h-8" }: IconProps) {
  return (
    <div
      className={`${className} rounded-full bg-white border border-slate-200 shadow-xs flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
    </div>
  );
}

/**
 * PhonePe official purple circle with Devanagari "पे" symbol.
 */
export function PhonePeIcon({ className = "w-8 h-8" }: IconProps) {
  return (
    <div
      className={`${className} rounded-full bg-[#5F259F] text-white shadow-xs flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" className="w-[68%] h-[68%]" fill="none">
        <path
          d="M9.5 10.2h13v2.3h-2.2v9.6h-2.7v-9.6h-3.8v4.3c0 2.5-1.4 3.9-3.6 3.9-1.2 0-2.1-.4-2.7-1.1l1.4-2c.4.4.8.6 1.2.6.7 0 1-.5 1-1.5v-4.2H9.5v-2.3z"
          fill="currentColor"
        />
        <path
          d="M19.8 10.2l-3.2-3.4 1.8-1.6 3.8 4.1-2.4.9z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}

/**
 * Paytm official dual-tone Pay + tm wordmark badge.
 */
export function PaytmIcon({ className = "w-8 h-8" }: IconProps) {
  return (
    <div
      className={`${className} rounded-full bg-white border border-slate-200 shadow-xs flex items-center justify-center shrink-0 px-1`}
      aria-hidden="true"
    >
      <span className="font-black text-[9px] leading-none tracking-tighter">
        <span className="text-[#002970]">Pay</span>
        <span className="text-[#00BAF2]">tm</span>
      </span>
    </div>
  );
}

/**
 * BHIM UPI official saffron & green double-chevron arrow emblem.
 */
export function BhimUpiIcon({ className = "w-8 h-8" }: IconProps) {
  return (
    <div
      className={`${className} rounded-full bg-white border border-slate-200 shadow-xs flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]">
        <polygon points="8,4 16,12 8,20 11,12" fill="#F47920" />
        <polygon points="12.5,4 20.5,12 12.5,20 15.5,12" fill="#008B45" />
      </svg>
    </div>
  );
}

export function UpiAppBadge({
  appId,
  className = "w-8 h-8",
}: {
  appId: string;
  className?: string;
}) {
  switch (appId) {
    case "gpay":
      return <GooglePayIcon className={className} />;
    case "phonepe":
      return <PhonePeIcon className={className} />;
    case "paytm":
      return <PaytmIcon className={className} />;
    case "bhim":
    default:
      return <BhimUpiIcon className={className} />;
  }
}
