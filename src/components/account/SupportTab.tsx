import { statusLabel } from "@/components/track/constants";
import { formatDate } from "@/lib/utils";
import { buildWhatsAppSupportUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import type { AccountCustomer, AccountNotification, BookingSummary, OrderSummary } from "./types";

interface SupportTabProps {
  customer: AccountCustomer;
  serviceBookings: BookingSummary[];
  productOrders: OrderSummary[];
  notifications: AccountNotification[];
  whatsappNumber: string;
  waSelectedRef: string;
  setWaSelectedRef: (value: string) => void;
  waQuestion: string;
  setWaQuestion: (value: string) => void;
}

export function SupportTab({
  customer,
  serviceBookings,
  productOrders,
  notifications,
  whatsappNumber,
  waSelectedRef,
  setWaSelectedRef,
  waQuestion,
  setWaQuestion,
}: SupportTabProps) {
  const selectedBooking = serviceBookings.find(
    (b) => `BOOKING:${b.id}` === waSelectedRef
  );
  const selectedOrder = productOrders.find(
    (o) => `ORDER:${o.id}` === waSelectedRef
  );
  const supportUrl = buildWhatsAppSupportUrl({
    whatsappNumber,
    customerName: customer.name,
    customerPhone: customer.phone,
    bookingNumber: selectedBooking?.bookingNumber,
    deviceLabel: selectedBooking
      ? `${selectedBooking.brand} ${selectedBooking.model}`
      : null,
    bookingStatus: selectedBooking?.status,
    orderNumber: selectedOrder?.orderNumber,
    message: waQuestion,
  });
  const quickQuestions = [
    "What is the current status of my repair?",
    "When will the technician arrive for pickup / delivery?",
    "I have a question about my repair quotation & pricing.",
    "I need help with a new mobile repair or product inquiry.",
  ];

  return (
    <div className="grid gap-10 lg:grid-cols-3">
      <div className="lg:col-span-2 space-y-5">
        <div>
          <h2 className="section-title">WhatsApp support</h2>
          <p className="mt-1 text-slate-600">
            Chat with our service and support team. WhatsApp opens with your account and selected booking details filled in.
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Logged in as <span className="font-semibold text-navy-900">{customer.name}</span>, <span className="tabular whitespace-nowrap">+91 {customer.phone}</span>
          </p>
        </div>

        <div>
          <label htmlFor="wa-ref" className="field-label">What is your question about?</label>
          <select id="wa-ref" value={waSelectedRef} onChange={(e) => setWaSelectedRef(e.target.value)} className="field">
            <option value="GENERAL">General / New Service or Product Question</option>
            {serviceBookings.map((b) => (
              <option key={b.id} value={`BOOKING:${b.id}`}>
                Service {b.bookingNumber}: {b.brand} {b.model} ({statusLabel(b.status)})
              </option>
            ))}
            {productOrders.map((o) => (
              <option key={o.id} value={`ORDER:${o.id}`}>
                Order {o.orderNumber} ({statusLabel(o.status)})
              </option>
            ))}
          </select>
        </div>

        <fieldset>
          <legend className="field-label">Quick topics</legend>
          <div className="grid sm:grid-cols-2 gap-2">
            {quickQuestions.map((q) => (
              <button
                key={q}
                type="button"
                aria-pressed={waQuestion === q}
                onClick={() => setWaQuestion(q)}
                className={`min-h-12 rounded-xl border-2 px-3 py-2 text-left text-sm font-semibold transition-colors ${
                  waQuestion === q
                    ? "border-navy-900 bg-navy-900 text-white"
                    : "border-slate-200 bg-white text-navy-900 hover:border-navy-900"
                }`}
              >
                {q}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="wa-message" className="field-label">Your message</label>
          <textarea
            id="wa-message"
            rows={4}
            value={waQuestion}
            onChange={(e) => setWaQuestion(e.target.value)}
            placeholder="Write your repair question, pickup timing request, or anything else..."
            className="field py-3 resize-none"
          />
        </div>

        <a href={supportUrl} target="_blank" rel="noopener noreferrer" className="btn-primary w-full sm:w-auto">
          <WhatsAppIcon className="w-4 h-4" />
          Continue on WhatsApp
        </a>
      </div>

      <section className="ruled lg:max-h-[640px] lg:overflow-y-auto self-start w-full">
        <h3 className="text-xl font-bold text-navy-900">
          Notifications <span className="tabular text-slate-600">{notifications.length}</span>
        </h3>

        {notifications.length === 0 ? (
          <p className="py-4 text-slate-600">You&apos;re all caught up. No pending account alerts.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-200">
            {notifications.map((n) => (
              <li key={n.id} className="py-3">
                <p className="font-semibold text-navy-900">
                  {!n.isRead && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-primary" aria-label="Unread" />}
                  {n.title}
                </p>
                <p className="text-sm text-navy-700">{n.message}</p>
                <p className="text-sm text-slate-600">{formatDate(n.createdAt)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
