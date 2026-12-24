// Shapes of the Prisma records as they arrive from the API (JSON turns dates into strings).
import type {
  Customer,
  Payment,
  Refund,
  RepairQuotation,
  ServiceBooking,
  ServiceCategory,
  ServiceStatusHistory,
  ProductOrder,
  OrderItem,
} from "@prisma/client";

export type Serialized<T> = {
  [K in keyof T]: T[K] extends Date ? string : T[K] extends Date | null ? string | null : T[K];
};

export type PaymentWithRefunds = Serialized<Payment> & { refunds?: Serialized<Refund>[] };

export type BookingSummary = Serialized<ServiceBooking> & {
  serviceCategory?: Serialized<ServiceCategory> | null;
  quotation?: Serialized<RepairQuotation> | null;
  payments?: PaymentWithRefunds[];
  statusHistory?: Serialized<ServiceStatusHistory>[];
};

export type OrderSummary = Serialized<ProductOrder> & {
  items?: Serialized<OrderItem>[];
  payments?: PaymentWithRefunds[];
  refunds?: Serialized<Refund>[];
};

export type CustomerRecord = Serialized<Customer>;
