import type { Coupon } from "@prisma/client";

/** Active, inside its dates and not used up. */
export function isCouponUsable(coupon: Coupon, now = new Date()): boolean {
  return (
    coupon.isActive &&
    coupon.startDate <= now &&
    coupon.endDate >= now &&
    (coupon.usageLimit === null || coupon.usedCount < coupon.usageLimit)
  );
}
