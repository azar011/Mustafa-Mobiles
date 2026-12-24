"use client";

import { PageHeader } from "@/components/PageHeader";
import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PaymentModal } from "@/components/PaymentModal";
import { Loader2 } from "lucide-react";
import { TrackSearchForm } from "@/components/track/TrackSearchForm";
import { BookingResult } from "@/components/track/BookingResult";
import { OrderResult } from "@/components/track/OrderResult";
import { TrackCancelOrderModal } from "@/components/track/TrackCancelOrderModal";
import { getStageIndex } from "@/components/track/constants";

export default function TrackPage() {
  return (
    <Suspense
      fallback={
        <div className="py-24 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#155EEF] mx-auto" />
          <p className="text-xs text-[#667085] mt-2">Loading Live Tracking...</p>
        </div>
      }
    >
      <TrackContent />
    </Suspense>
  );
}

function TrackContent() {
  const searchParams = useSearchParams();
  const initBooking = searchParams.get("bookingNumber") || "";
  const initOrder = searchParams.get("orderNumber") || "";
  const initPhone = searchParams.get("phone") || "";

  const [refNumber, setRefNumber] = useState(initBooking || initOrder);
  const [phone, setPhone] = useState(initPhone);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [bookingData, setBookingData] = useState<any>(null);
  const [orderData, setOrderData] = useState<any>(null);

  // Customer Quotation Decision state
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [decisionNotes, setDecisionNotes] = useState("");
  const [paymentOrder, setPaymentOrder] = useState<any>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [generatingPayment, setGeneratingPayment] = useState(false);
  const [showAllTimelineStages, setShowAllTimelineStages] = useState(false);

  // Order cancellation state
  const [cancelOrderOpen, setCancelOrderOpen] = useState(false);
  const [cancelOrderReason, setCancelOrderReason] = useState("Changed my mind / ordered by mistake");
  const [cancelOrderUpi, setCancelOrderUpi] = useState("");
  const [cancellingOrder, setCancellingOrder] = useState(false);

  // Initiate direct online payment for quotation or pickup fee
  const handleInitiatePayment = async (type: "REPAIR_QUOTATION" | "PICKUP_FEE") => {
    if (!bookingData?.id) return;
    setGeneratingPayment(true);
    try {
      const res = await fetch(`/api/bookings/${bookingData.id}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, phone }),
      });
      const data = await res.json();
      if (!res.ok || !data.paymentOrder) {
        throw new Error(data.error || "Failed to initialize payment gateway.");
      }
      setPaymentOrder(data.paymentOrder);
      setIsPaymentModalOpen(true);
    } catch (e: any) {
      alert(e.message || "Failed to start payment. Please try again.");
    } finally {
      setGeneratingPayment(false);
    }
  };

  const handleTrack = async (ref = refNumber, ph = phone) => {
    if (!ref.trim() || !ph.trim()) {
      setError("Please provide both your Reference Number and 10-digit Mobile Number.");
      return;
    }

    setLoading(true);
    setError(null);
    setBookingData(null);
    setOrderData(null);

    const isOrder = ref.toUpperCase().includes("ORD");

    try {
      if (isOrder) {
        const res = await fetch(
          `/api/orders/track?orderNumber=${encodeURIComponent(ref.trim())}&phone=${encodeURIComponent(ph.trim())}`
        );
        const data = await res.json();
        if (!res.ok || !data.order) {
          throw new Error(data.error || "Order not found. Please verify details.");
        }
        setOrderData(data.order);
      } else {
        const res = await fetch(
          `/api/bookings/track?bookingNumber=${encodeURIComponent(ref.trim())}&phone=${encodeURIComponent(ph.trim())}`
        );
        const data = await res.json();
        if (!res.ok || !data.booking) {
          throw new Error(data.error || "Service booking not found. Please verify details.");
        }
        setBookingData(data.booking);
      }
    } catch (err: any) {
      setError(err.message || "Failed to locate your reference.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if ((initBooking || initOrder) && initPhone) {
      handleTrack(initBooking || initOrder, initPhone);
    }
  }, [initBooking, initOrder, initPhone]);

  // Auto-refresh active booking status so admin Accept/Reject reflects automatically
  useEffect(() => {
    if (!bookingData?.bookingNumber || !phone) return;
    if (["DELIVERED", "CANCELLED"].includes(bookingData.status)) return;

    const refreshBooking = async () => {
      try {
        const res = await fetch(
          `/api/bookings/track?bookingNumber=${encodeURIComponent(bookingData.bookingNumber)}&phone=${encodeURIComponent(phone.trim())}`
        );
        const data = await res.json();
        if (res.ok && data.booking) {
          setBookingData(data.booking);
        }
      } catch {}
    };

    const interval = setInterval(refreshBooking, 12000);
    window.addEventListener("focus", refreshBooking);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refreshBooking);
    };
  }, [bookingData?.bookingNumber, bookingData?.status, phone]);

  // Auto-refresh active product order status
  useEffect(() => {
    if (!orderData?.orderNumber || !phone) return;
    if (["DELIVERED", "CANCELLED", "REFUNDED"].includes(orderData.status)) return;

    const refreshOrder = async () => {
      try {
        const res = await fetch(
          `/api/orders/track?orderNumber=${encodeURIComponent(orderData.orderNumber)}&phone=${encodeURIComponent(phone.trim())}`
        );
        const data = await res.json();
        if (res.ok && data.order) {
          setOrderData(data.order);
        }
      } catch {}
    };

    const interval = setInterval(refreshOrder, 12000);
    window.addEventListener("focus", refreshOrder);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refreshOrder);
    };
  }, [orderData?.orderNumber, orderData?.status, phone]);

  const handleCancelOrder = async () => {
    if (!orderData?.id) return;
    setCancellingOrder(true);
    try {
      const res = await fetch(`/api/orders/${orderData.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: cancelOrderReason,
          phone,
          customerUpiId: cancelOrderUpi.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to cancel order.");
      }
      setCancelOrderOpen(false);
      await handleTrack(orderData.orderNumber, phone);
    } catch (err: any) {
      alert(err.message || "Failed to cancel order.");
    } finally {
      setCancellingOrder(false);
    }
  };

  // Customer quotation approval/rejection
  const handleQuotationDecision = async (approved: boolean) => {
    if (!bookingData?.id) return;
    setSubmittingDecision(true);
    try {
      const res = await fetch(`/api/bookings/${bookingData.id}/quotation`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          approved,
          customerNotes: decisionNotes,
          phone,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to process decision.");

      if (approved && data.paymentOrder) {
        setPaymentOrder(data.paymentOrder);
        setIsPaymentModalOpen(true);
      } else {
        alert(approved ? "Quotation Approved! Repair will begin." : "Quotation Rejected. Return delivery will be coordinated.");
        handleTrack();
      }
    } catch (e: any) {
      alert(e.message || "Error submitting decision");
    } finally {
      setSubmittingDecision(false);
    }
  };

  const activeStageIdx = bookingData ? getStageIndex(bookingData.status) : 0;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8 overflow-x-clip">
      <PageHeader title="Where is my phone?">
        Enter your booking or order number and the mobile number you used.
      </PageHeader>

      {/* Search Input Box */}
      <TrackSearchForm
        refNumber={refNumber}
        setRefNumber={setRefNumber}
        phone={phone}
        setPhone={setPhone}
        loading={loading}
        error={error}
        handleTrack={handleTrack}
      />

      {/* ================= SERVICE BOOKING RESULTS ================= */}
      {bookingData && (
        <BookingResult
          bookingData={bookingData}
          activeStageIdx={activeStageIdx}
          showAllTimelineStages={showAllTimelineStages}
          setShowAllTimelineStages={setShowAllTimelineStages}
          decisionNotes={decisionNotes}
          setDecisionNotes={setDecisionNotes}
          handleQuotationDecision={handleQuotationDecision}
          submittingDecision={submittingDecision}
          handleInitiatePayment={handleInitiatePayment}
          generatingPayment={generatingPayment}
        />
      )}

      {/* ================= PRODUCT ORDER RESULTS ================= */}
      {orderData && (
        <OrderResult
          orderData={orderData}
          setCancelOrderUpi={setCancelOrderUpi}
          setCancelOrderOpen={setCancelOrderOpen}
        />
      )}

      {/* Cancel Order Modal on Track Page */}
      {cancelOrderOpen && orderData && (
        <TrackCancelOrderModal
          orderData={orderData}
          setCancelOrderOpen={setCancelOrderOpen}
          cancelOrderReason={cancelOrderReason}
          setCancelOrderReason={setCancelOrderReason}
          cancelOrderUpi={cancelOrderUpi}
          setCancelOrderUpi={setCancelOrderUpi}
          cancellingOrder={cancellingOrder}
          handleCancelOrder={handleCancelOrder}
        />
      )}

      {/* Verified Embedded Payment Modal for Quotation / Pickup online payment */}
      {isPaymentModalOpen && paymentOrder && (
        <PaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          orderData={{
            amount: paymentOrder.amount,
            paymentType: paymentOrder.paymentType || "REPAIR_QUOTATION",
            gatewayOrderId: paymentOrder.gatewayOrderId,
            bookingNumber: bookingData?.bookingNumber,
            title:
              paymentOrder.paymentType === "PICKUP_FEE"
                ? "Doorstep Pickup Fee Payment"
                : "Approved Repair Quotation Payment",
            customerPhone: bookingData?.customer?.phone,
            customerName: bookingData?.customer?.name,
            customerUpiId: bookingData?.customerUpiId,
            businessUpiId: paymentOrder.businessUpiId,
            bankName: paymentOrder.bankName,
            bankAccountName: paymentOrder.bankAccountName,
          }}
          onSuccess={() => {
            setIsPaymentModalOpen(false);
            alert("UTR received. The shop will check its bank and confirm your payment.");
            handleTrack();
          }}
        />
      )}
    </div>
  );
}
