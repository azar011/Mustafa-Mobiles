import type { RepairQuotationItem, RepairQuotation } from "@prisma/client";
import type { BookingSummary, CustomerRecord, OrderSummary, Serialized } from "@/components/api-types";

export type TrackedBooking = BookingSummary & {
  customer?: CustomerRecord | null;
  quotation?: (Serialized<RepairQuotation> & { items: Serialized<RepairQuotationItem>[] }) | null;
};
export type TrackedOrder = OrderSummary & { customer?: CustomerRecord | null };
export type PaymentKind = "REPAIR_QUOTATION" | "PICKUP_FEE";
