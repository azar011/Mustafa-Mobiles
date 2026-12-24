import type { Address, Notification } from "@prisma/client";
import type { BookingSummary, CustomerRecord, OrderSummary, Serialized } from "@/components/api-types";

export type { BookingSummary, OrderSummary };
export type AccountTab = "BOOKINGS" | "ORDERS" | "MESSAGES" | "ADDRESSES" | "PROFILE";
export type AuthMode = "SIGNIN" | "REGISTER";
export type AccountCustomer = CustomerRecord;
export type AccountAddress = Serialized<Address>;
export type AccountNotification = Serialized<Notification>;
