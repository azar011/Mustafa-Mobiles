import type { Address, ServiceBooking } from "@prisma/client";
import type { CustomerRecord, Serialized } from "@/components/api-types";

export type BookingStep = 1 | 2 | 3 | 4 | 5 | 6;
export type BookingCustomer = CustomerRecord & { addresses?: Serialized<Address>[] };
export type ConfirmedBooking = Serialized<ServiceBooking>;
/** A service from /api/services, or one of the built-in fallback categories. */
export type ProblemOption = { id: string; name: string; slug: string; icon?: string | null };
