import { Check, CheckCircle2, FileText, MapPin, Phone, ShieldCheck, Truck, Wrench } from "lucide-react";

// 11 Timeline Stages as specified
export const TIMELINE_STAGES = [
  { key: "BOOKING_CONFIRMED", label: "Pickup Requested", icon: Phone },
  { key: "PICKUP_SCHEDULED", label: "Pickup Accepted", icon: CheckCircle2 },
  { key: "DEVICE_COLLECTED", label: "Device Collected", icon: Truck },
  { key: "RECEIVED_AT_SHOP", label: "Received at Shop", icon: MapPin },
  { key: "INSPECTION_COMPLETED", label: "Inspection Completed", icon: ShieldCheck },
  { key: "QUOTATION_SENT", label: "Quotation Sent", icon: FileText },
  { key: "REPAIR_APPROVED", label: "Repair Approved", icon: Check },
  { key: "REPAIR_IN_PROGRESS", label: "Repair in Progress", icon: Wrench },
  { key: "REPAIR_COMPLETED", label: "Repair Completed", icon: CheckCircle2 },
  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery", icon: Truck },
  { key: "DELIVERED", label: "Delivered", icon: CheckCircle2 },
];

export const STAGE_DESCRIPTIONS: Record<number, string> = {
  0: "Pickup request received! Admin will call you shortly to confirm your device issue and accept or reject the pickup.",
  1: "Admin called and accepted your pickup! Doorstep device collection is now scheduled.",
  2: "Device collected from your doorstep and in transit to shop.",
  3: "Device safely received at Mustafa Mobile workshop desk.",
  4: "Certified diagnostics completed by technician. Preparing estimate.",
  5: "Official repair quotation prepared. Review & approve below.",
  6: "Quotation approved by you. Technician is servicing device.",
  7: "Repair actively underway with original OEM replacement components.",
  8: "Repair completed and passed quality tests. Preparing return.",
  9: "Repaired device is out for delivery back to your doorstep.",
  10: "Device delivered to customer and service complete. Thank you!",
};

export function getStageIndex(status: string): number {
  const map: Record<string, number> = {
    PENDING_PAYMENT: 0,
    PAYMENT_COMPLETED: 0,
    PICKUP_REQUESTED: 0,
    PICKUP_ASSIGNED: 1,
    PICKUP_SCHEDULED: 1,
    DEVICE_PICKED_UP: 2,
    RECEIVED_AT_SHOP: 3,
    UNDER_INSPECTION: 4,
    INSPECTION_COMPLETED: 4,
    REPAIR_ESTIMATE_PREPARED: 5,
    AWAITING_CUSTOMER_APPROVAL: 5,
    QUOTATION_SENT: 5,
    REPAIR_APPROVED: 6,
    REPAIR_IN_PROGRESS: 7,
    REPAIR_COMPLETED: 8,
    READY_FOR_DELIVERY: 8,
    DELIVERY_ASSIGNED: 9,
    OUT_FOR_DELIVERY: 9,
    DELIVERED: 10,
    CANCELLED: -1,
  };
  return map[status] ?? 0;
}

/** "REPAIR_IN_PROGRESS" -> "Repair in progress" */
export function statusLabel(status: string): string {
  const words = status.replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
