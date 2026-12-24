"use client";

import React, { useState, useEffect } from "react";
import { DEFAULT_WHATSAPP_NUMBER } from "@/lib/whatsapp";
import { Loader2 } from "lucide-react";
import { AuthScreen } from "@/components/account/AuthScreen";
import { ProfileHeader } from "@/components/account/ProfileHeader";
import { TabNav } from "@/components/account/TabNav";
import { BookingsTab } from "@/components/account/BookingsTab";
import { OrdersTab } from "@/components/account/OrdersTab";
import { SupportTab } from "@/components/account/SupportTab";
import { AddressesTab } from "@/components/account/AddressesTab";
import { ProfileTab } from "@/components/account/ProfileTab";
import { CancelOrderModal } from "@/components/account/CancelOrderModal";

export default function AccountPage() {
  const [customer, setCustomer] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Authentication mode: 'SIGNIN' | 'REGISTER'
  const [authMode, setAuthMode] = useState<"SIGNIN" | "REGISTER">("SIGNIN");

  // Form states
  const [phoneInput, setPhoneInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [pin, setPin] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccessMsg, setAuthSuccessMsg] = useState<string | null>(null);


  // Active dashboard tab: 'BOOKINGS' | 'ORDERS' | 'MESSAGES' | 'ADDRESSES' | 'PROFILE'
  const [activeTab, setActiveTab] = useState<"BOOKINGS" | "ORDERS" | "MESSAGES" | "ADDRESSES" | "PROFILE">("BOOKINGS");

  // WhatsApp Support & Notification state
  const [whatsappNumber, setWhatsappNumber] = useState(DEFAULT_WHATSAPP_NUMBER);
  const [waSelectedRef, setWaSelectedRef] = useState("GENERAL");
  const [waQuestion, setWaQuestion] = useState("");
  const [notifications, setNotifications] = useState<any[]>([]);

  // Profile edit state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Order cancellation modal state
  const [cancelOrderTarget, setCancelOrderTarget] = useState<any>(null);
  const [cancelOrderReason, setCancelOrderReason] = useState("Changed my mind / ordered by mistake");
  const [cancelOrderUpi, setCancelOrderUpi] = useState("");
  const [cancellingOrder, setCancellingOrder] = useState(false);

  const fetchNotifications = async () => {
    if (!customer?.id) return;
    try {
      const res = await fetch(`/api/notifications?customerId=${customer.id}`);
      const data = await res.json();
      if (data.success) {
        setNotifications(data.notifications || []);
      }
    } catch {}
  };

  const fetchCustomer = (silent = false) => {
    if (!silent) setLoading(true);
    fetch("/api/auth/customer/me")
      .then((res) => res.json())
      .then((data) => {
        setCustomer(data.customer || null);
        if (data.customer) {
          setEditName(data.customer.name || "");
          setEditEmail(data.customer.email || "");
          setEditPhone(data.customer.phone || "");
        }
      })
      .catch(() => {
        if (!silent) setCustomer(null);
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    fetchCustomer();
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data?.settings?.whatsappNumber) {
          setWhatsappNumber(data.settings.whatsappNumber);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!customer?.id) return;
    fetchNotifications();

    const refreshAll = () => {
      fetchCustomer(true);
      fetchNotifications();
    };
    const interval = setInterval(refreshAll, 12000);
    window.addEventListener("focus", refreshAll);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", refreshAll);
    };
  }, [customer?.id]);

  // Standard Phone Login / Register Handler
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phoneInput.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      setAuthError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (authMode === "REGISTER" && !nameInput.trim()) {
      setAuthError("Please enter your full name to register an account.");
      return;
    }

    setLoggingIn(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/auth/customer/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: authMode === "SIGNIN" ? "SIGNIN" : "SIGNUP",
          phone: cleanPhone,
          pin,
          name: nameInput.trim() || undefined,
          email: emailInput.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Authentication failed.");
      }
      setAuthSuccessMsg("Signed in successfully!");
      window.dispatchEvent(new Event("mm-auth-changed"));
      fetchCustomer();
    } catch (err: any) {
      setAuthError(err.message || "Failed to sign in. Please try again.");
    } finally {
      setLoggingIn(false);
    }
  };

  // Save profile updates
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/customer/update", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          email: editEmail,
          phone: editPhone,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update profile.");
      }
      setIsEditingProfile(false);
      fetchCustomer();
    } catch (err: any) {
      alert(err.message || "Failed to save profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/customer/logout", { method: "POST" });
    setCustomer(null);
    setPin("");
    setAuthSuccessMsg("");
    window.dispatchEvent(new Event("mm-auth-changed"));
  };

  const openCancelOrderModal = (order: any) => {
    const pmt = (order.payments || []).find((p: any) => p.status === "SUCCESS");
    const defaultUpi =
      pmt?.customerUpiId ||
      "";
    setCancelOrderTarget(order);
    setCancelOrderReason("Changed my mind / ordered by mistake");
    setCancelOrderUpi(defaultUpi);
  };

  const handleConfirmCancelOrder = async () => {
    if (!cancelOrderTarget) return;
    setCancellingOrder(true);
    try {
      const res = await fetch(`/api/orders/${cancelOrderTarget.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: cancelOrderReason,
          phone: customer?.phone,
          customerUpiId: cancelOrderUpi.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to cancel order.");
      }
      setCancelOrderTarget(null);
      fetchCustomer(true);
      fetchNotifications();
    } catch (err: any) {
      alert(err.message || "Could not cancel order.");
    } finally {
      setCancellingOrder(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center space-y-3">
        <Loader2 className="w-10 h-10 animate-spin text-[#155EEF] mx-auto" />
        <p className="text-xs text-[#667085] font-semibold">Loading Customer Portal...</p>
      </div>
    );
  }

  // ==========================================
  // UN-AUTHENTICATED: MOBILE SIGN IN
  // ==========================================
  if (!customer) {
    return (
      <AuthScreen
        authMode={authMode}
        setAuthMode={setAuthMode}
        authError={authError}
        setAuthError={setAuthError}
        authSuccessMsg={authSuccessMsg}
        handleAuthSubmit={handleAuthSubmit}
        nameInput={nameInput}
        setNameInput={setNameInput}
        phoneInput={phoneInput}
        setPhoneInput={setPhoneInput}
        pin={pin}
        setPin={setPin}
        emailInput={emailInput}
        setEmailInput={setEmailInput}
        loggingIn={loggingIn}
      />
    );
  }

  // ==========================================
  // AUTHENTICATED: MODERN CUSTOMER PORTAL
  // ==========================================
  const serviceBookings = customer.serviceBookings || [];
  const productOrders = customer.productOrders || [];
  const addresses = customer.addresses || [];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 overflow-x-clip">
      {/* 1. HERO CUSTOMER PROFILE HEADER */}
      <ProfileHeader
        customer={customer}
        handleLogout={handleLogout}
      />

      {/* 3. MODERN TAB NAVIGATION BAR */}
      <TabNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        serviceBookings={serviceBookings}
        productOrders={productOrders}
        addresses={addresses}
      />

      {/* 4. TAB CONTENTS */}
      <div key={activeTab} className="step-in">
        {/* TAB 1: SERVICE BOOKINGS */}
        {activeTab === "BOOKINGS" && (
          <BookingsTab
            customer={customer}
            serviceBookings={serviceBookings}
            whatsappNumber={whatsappNumber}
          />
        )}

        {/* TAB 2: PRODUCT ORDERS */}
        {activeTab === "ORDERS" && (
          <OrdersTab
            customer={customer}
            productOrders={productOrders}
            whatsappNumber={whatsappNumber}
            openCancelOrderModal={openCancelOrderModal}
          />
        )}

        {/* TAB 3: WHATSAPP SUPPORT & NOTIFICATIONS */}
        {activeTab === "MESSAGES" && (
          <SupportTab
            customer={customer}
            serviceBookings={serviceBookings}
            productOrders={productOrders}
            notifications={notifications}
            whatsappNumber={whatsappNumber}
            waSelectedRef={waSelectedRef}
            setWaSelectedRef={setWaSelectedRef}
            waQuestion={waQuestion}
            setWaQuestion={setWaQuestion}
          />
        )}

        {/* TAB 4: SAVED ADDRESSES */}
        {activeTab === "ADDRESSES" && (
          <AddressesTab
            addresses={addresses}
          />
        )}

        {/* TAB 4: PROFILE DETAILS */}
        {activeTab === "PROFILE" && (
          <ProfileTab
            customer={customer}
            isEditingProfile={isEditingProfile}
            setIsEditingProfile={setIsEditingProfile}
            handleSaveProfile={handleSaveProfile}
            editName={editName}
            setEditName={setEditName}
            editEmail={editEmail}
            setEditEmail={setEditEmail}
            editPhone={editPhone}
            setEditPhone={setEditPhone}
            savingProfile={savingProfile}
          />
        )}
      </div>

      {/* Cancel Order Modal */}
      {cancelOrderTarget && (
        <CancelOrderModal
          cancelOrderTarget={cancelOrderTarget}
          setCancelOrderTarget={setCancelOrderTarget}
          cancelOrderReason={cancelOrderReason}
          setCancelOrderReason={setCancelOrderReason}
          cancelOrderUpi={cancelOrderUpi}
          setCancelOrderUpi={setCancelOrderUpi}
          cancellingOrder={cancellingOrder}
          handleConfirmCancelOrder={handleConfirmCancelOrder}
        />
      )}
    </div>
  );
}
