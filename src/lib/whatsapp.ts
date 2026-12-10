export const DEFAULT_WHATSAPP_NUMBER = "916380166056";

/**
 * Normalizes a configured WhatsApp number into digits suitable for wa.me links.
 * Prepends India country code (91) when given a 10-digit mobile number.
 */
export function normalizeWhatsAppNumber(raw?: string | null): string {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return DEFAULT_WHATSAPP_NUMBER;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export interface WhatsAppSupportParams {
  whatsappNumber?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  bookingNumber?: string | null;
  deviceLabel?: string | null;
  bookingStatus?: string | null;
  orderNumber?: string | null;
  message?: string | null;
}

/**
 * Builds a pre-filled WhatsApp support URL containing logged-in customer
 * details, optional booking/order reference, and the customer's question.
 */
export function buildWhatsAppSupportUrl({
  whatsappNumber,
  customerName,
  customerPhone,
  bookingNumber,
  deviceLabel,
  bookingStatus,
  orderNumber,
  message,
}: WhatsAppSupportParams): string {
  const target = normalizeWhatsAppNumber(whatsappNumber);
  const lines: string[] = ["Hello Mustafa Mobiles Support,"];

  if (customerName || customerPhone) {
    const identity = [customerName, customerPhone].filter(Boolean).join(" | ");
    lines.push(`Customer: ${identity}`);
  }

  if (bookingNumber) {
    const devicePart = deviceLabel ? ` (${deviceLabel})` : "";
    const statusPart = bookingStatus ? ` - Status: ${bookingStatus.replace(/_/g, " ")}` : "";
    lines.push(`Service Booking: ${bookingNumber}${devicePart}${statusPart}`);
  } else if (orderNumber) {
    lines.push(`Product Order: ${orderNumber}`);
  }

  const question = (message || "").trim();
  if (question) {
    lines.push("", `Question: ${question}`);
  } else if (!bookingNumber && !orderNumber) {
    lines.push("", "I need assistance with a mobile service / order.");
  } else {
    lines.push("", "I have a question regarding this request.");
  }

  return `https://wa.me/${target}?text=${encodeURIComponent(lines.join("\n"))}`;
}

/**
 * Builds a WhatsApp link for admin/staff to message a customer directly.
 */
export function buildCustomerWhatsAppUrl(
  customerPhone?: string | null,
  prefillMessage?: string | null
): string | null {
  const digits = (customerPhone || "").replace(/\D/g, "");
  if (!digits) return null;
  const target = normalizeWhatsAppNumber(digits.slice(-10));
  const text = (prefillMessage || "").trim();
  return text
    ? `https://wa.me/${target}?text=${encodeURIComponent(text)}`
    : `https://wa.me/${target}`;
}
