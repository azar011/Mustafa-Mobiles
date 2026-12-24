import { PendingPaymentNotices } from "./PendingPaymentNotices";
import { BookingHeader } from "./BookingHeader";
import { PickupStatusBanners } from "./PickupStatusBanners";
import { CancelledNotice } from "./CancelledNotice";
import { ServiceTimeline } from "./ServiceTimeline";
import { BookingSummaryGrid } from "./BookingSummaryGrid";
import { OutOfRangeNotice } from "./OutOfRangeNotice";
import { QuotationSection } from "./QuotationSection";
import { AuditTrail } from "./AuditTrail";
import type { PaymentKind, TrackedBooking } from "./types";

interface BookingResultProps {
  bookingData: TrackedBooking;
  activeStageIdx: number;
  showAllTimelineStages: boolean;
  setShowAllTimelineStages: (show: boolean) => void;
  decisionNotes: string;
  setDecisionNotes: (value: string) => void;
  handleQuotationDecision: (approved: boolean) => void;
  submittingDecision: boolean;
  handleInitiatePayment: (type: PaymentKind) => void;
  generatingPayment: boolean;
}

export function BookingResult({
  bookingData,
  activeStageIdx,
  showAllTimelineStages,
  setShowAllTimelineStages,
  decisionNotes,
  setDecisionNotes,
  handleQuotationDecision,
  submittingDecision,
  handleInitiatePayment,
  generatingPayment,
}: BookingResultProps) {
  return (
    <div className="step-in space-y-8">
      <PendingPaymentNotices payments={bookingData.payments} />
      <BookingHeader bookingData={bookingData} />

      {/* Awaiting admin call / pickup accepted */}
      <PickupStatusBanners
        bookingData={bookingData}
        handleInitiatePayment={handleInitiatePayment}
        generatingPayment={generatingPayment}
      />

      {bookingData.status === "CANCELLED" ? (
        <CancelledNotice bookingData={bookingData} />
      ) : (
        <ServiceTimeline
          activeStageIdx={activeStageIdx}
          showAllTimelineStages={showAllTimelineStages}
          setShowAllTimelineStages={setShowAllTimelineStages}
        />
      )}

      {/* Quotation approval sits above the details: it needs the customer's action */}
      {bookingData.quotation && (
        <QuotationSection
          quotation={bookingData.quotation}
          bookingData={bookingData}
          decisionNotes={decisionNotes}
          setDecisionNotes={setDecisionNotes}
          handleQuotationDecision={handleQuotationDecision}
          submittingDecision={submittingDecision}
          handleInitiatePayment={handleInitiatePayment}
          generatingPayment={generatingPayment}
        />
      )}

      <BookingSummaryGrid
        bookingData={bookingData}
        handleInitiatePayment={handleInitiatePayment}
        generatingPayment={generatingPayment}
      />

      {bookingData.distanceKm > 20 && (
        <OutOfRangeNotice bookingData={bookingData} />
      )}

      <AuditTrail bookingData={bookingData} />
    </div>
  );
}
