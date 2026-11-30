"use client";

import React, { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  MessageSquare,
  X,
  Send,
  Loader2,
  Sparkles,
  CheckCircle2,
  Phone,
  Clock,
  ShieldCheck,
  Minimize2,
  ChevronDown,
} from "lucide-react";

export function CustomerChatWidget() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [customer, setCustomer] = useState<any>(null);
  const [guestPhone, setGuestPhone] = useState("");
  const [guestName, setGuestName] = useState("");
  const [hasPromptedGuest, setHasPromptedGuest] = useState(false);

  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [lastNotification, setLastNotification] = useState<string | null>(null);
  const [showNotificationToast, setShowNotificationToast] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevMsgCountRef = useRef(0);

  // Hide widget completely on admin paths
  const isAdminRoute = pathname?.startsWith("/admin");

  // Fetch logged in customer on mount
  useEffect(() => {
    if (isAdminRoute) return;

    fetch("/api/auth/customer/me")
      .then((res) => res.json())
      .then((data) => {
        if (data.customer) {
          setCustomer(data.customer);
        } else {
          // Check local storage for guest customer details
          const savedPhone = localStorage.getItem("mm_customer_phone") || "";
          const savedName = localStorage.getItem("mm_customer_name") || "";
          if (savedPhone) {
            setGuestPhone(savedPhone);
            setGuestName(savedName);
          }
        }
      })
      .catch(() => {});
  }, [isAdminRoute]);

  const activeCustomerId = customer?.id;
  const activePhone = customer?.phone || guestPhone;

  // Poll for messages and unread notifications
  const fetchMessages = async (markAsRead = false) => {
    if (!activeCustomerId && !activePhone) return;

    try {
      const url = activeCustomerId
        ? `/api/chat/messages?customerId=${activeCustomerId}`
        : `/api/chat/messages?phone=${encodeURIComponent(activePhone)}`;

      const res = await fetch(url);
      const data = await res.json();

      if (data.success && Array.isArray(data.messages)) {
        setMessages(data.messages);
        setUnreadCount(data.unreadCount || 0);

        // Notify customer if new admin message arrived
        if (data.messages.length > prevMsgCountRef.current) {
          const lastMsg = data.messages[data.messages.length - 1];
          if (lastMsg && lastMsg.senderType === "ADMIN") {
            setLastNotification(lastMsg.message);
            if (!isOpen) {
              setShowNotificationToast(true);
            }
          }
        }
        prevMsgCountRef.current = data.messages.length;

        // If open, mark messages as read
        if (markAsRead && data.unreadCount > 0 && (activeCustomerId || activePhone)) {
          fetch("/api/chat/read", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              customerId: activeCustomerId,
              reader: "CUSTOMER",
            }),
          }).catch(() => {});
          setUnreadCount(0);
          setShowNotificationToast(false);
        }
      }
    } catch {}
  };

  useEffect(() => {
    if (isAdminRoute) return;
    fetchMessages(isOpen);

    // Dynamic polling interval (faster when chat is open)
    const intervalTime = isOpen ? 3500 : 10000;
    const timer = setInterval(() => {
      fetchMessages(isOpen);
    }, intervalTime);

    return () => clearInterval(timer);
  }, [isOpen, activeCustomerId, activePhone, isAdminRoute]);

  // Scroll to bottom when messages update or chat is opened
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newMessage.trim() || sending) return;

    // If guest with no phone, request phone number first
    if (!customer && !guestPhone) {
      setHasPromptedGuest(true);
      return;
    }

    const textToSend = newMessage.trim();
    setNewMessage("");
    setSending(true);

    try {
      const res = await fetch("/api/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: activeCustomerId,
          phone: activePhone,
          senderName: customer?.name || guestName || "Customer",
          senderType: "CUSTOMER",
          message: textToSend,
        }),
      });

      const data = await res.json();
      if (data.success && data.message) {
        setMessages((prev) => [...prev, data.message]);
        fetchMessages(true);
      }
    } catch (err) {
      console.error("Failed to send message:", err);
    } finally {
      setSending(false);
    }
  };

  const handleSaveGuestInfo = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = guestPhone.replace(/\D/g, "");
    if (clean.length < 10) {
      alert("Please enter a valid 10-digit mobile number.");
      return;
    }
    localStorage.setItem("mm_customer_phone", clean);
    localStorage.setItem("mm_customer_name", guestName.trim() || "Customer");
    setHasPromptedGuest(false);
    fetchMessages(true);
  };

  const handleQuickQuestion = (text: string) => {
    setNewMessage(text);
  };

  if (isAdminRoute) return null;

  return (
    <div className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-50 flex flex-col items-end">
      {/* Toast Notification when new message arrives and chat is closed */}
      {!isOpen && showNotificationToast && lastNotification && (
        <div
          onClick={() => {
            setIsOpen(true);
            setShowNotificationToast(false);
          }}
          className="mb-3 max-w-xs sm:max-w-sm bg-[#101828] text-white p-3.5 rounded-2xl shadow-2xl border border-slate-700 animate-in slide-in-from-bottom-3 duration-300 cursor-pointer hover:bg-slate-900 transition-all flex items-start gap-3"
        >
          <div className="w-8 h-8 rounded-full bg-[#155EEF] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
            MM
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-white">Mustafa Support</span>
              <span className="text-[10px] text-blue-400 font-semibold">Just now</span>
            </div>
            <p className="text-xs text-slate-300 truncate mt-0.5">{lastNotification}</p>
            <span className="text-[10px] text-[#155EEF] font-bold block mt-1">Tap to chat with admin →</span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowNotificationToast(false);
            }}
            className="text-slate-400 hover:text-white p-0.5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Expanded Chat Box */}
      {isOpen && (
        <div className="w-[calc(100vw-32px)] sm:w-96 h-[480px] max-h-[80vh] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col animate-in zoom-in-95 duration-200 mb-3">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-[#101828] via-[#1D2939] to-[#155EEF] text-white flex items-center justify-between shadow-xs shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <div className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center font-black text-sm text-white">
                  MM
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-[#101828] rounded-full"></span>
              </div>
              <div>
                <h3 className="font-black text-sm leading-tight flex items-center gap-1.5">
                  Mustafa Mobiles Support
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-300" />
                </h3>
                <p className="text-[10px] text-emerald-300 font-semibold flex items-center gap-1">
                  <span>●</span> Admin Live Assistance
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                title="Close chat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Guest Identity Form Prompt if not logged in */}
          {hasPromptedGuest && (
            <div className="p-4 bg-blue-50 border-b border-blue-200 space-y-2 text-xs shrink-0 animate-in fade-in">
              <p className="font-bold text-[#101828]">Enter your mobile to start chatting with Mustafa:</p>
              <form onSubmit={handleSaveGuestInfo} className="space-y-2">
                <input
                  type="text"
                  placeholder="Your Name (Optional)"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="tel"
                    maxLength={10}
                    required
                    placeholder="10-digit mobile number"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-mono font-bold"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs rounded-xl shadow-xs"
                  >
                    Start
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#f8fafc] text-xs">
            {/* Welcome Message from Shop */}
            <div className="flex items-start gap-2 max-w-[85%]">
              <div className="w-7 h-7 rounded-full bg-[#155EEF] text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5 shadow-2xs">
                MM
              </div>
              <div className="space-y-1">
                <div className="p-3 rounded-2xl rounded-tl-xs bg-white border border-slate-200 text-[#101828] shadow-2xs leading-relaxed">
                  <p className="font-bold text-[#155EEF] text-[11px] mb-0.5">Mustafa Mobiles Support</p>
                  <p>
                    Hello! Welcome to Mustafa Mobiles Tiruchirappalli. How can we help you today with your repair, pickup, or quotation?
                  </p>
                </div>
                <span className="text-[10px] text-slate-400 block px-1">Shop Official</span>
              </div>
            </div>

            {/* Conversation Messages */}
            {messages.map((m) => {
              const isAdmin = m.senderType === "ADMIN";
              return (
                <div
                  key={m.id}
                  className={`flex items-start gap-2 ${isAdmin ? "max-w-[85%]" : "max-w-[85%] ml-auto flex-row-reverse"}`}
                >
                  {isAdmin && (
                    <div className="w-7 h-7 rounded-full bg-[#155EEF] text-white flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5 shadow-2xs">
                      MM
                    </div>
                  )}
                  <div className="space-y-1">
                    <div
                      className={`p-3 rounded-2xl shadow-2xs leading-relaxed ${
                        isAdmin
                          ? "bg-white border border-slate-200 text-[#101828] rounded-tl-xs"
                          : "bg-[#155EEF] text-white rounded-tr-xs"
                      }`}
                    >
                      {isAdmin && (
                        <p className="font-bold text-[#155EEF] text-[10px] mb-0.5">
                          {m.senderName || "Mustafa (Admin)"}
                        </p>
                      )}
                      <p className="whitespace-pre-wrap">{m.message}</p>
                    </div>
                    <div className={`flex items-center gap-1.5 px-1 text-[10px] text-slate-400 ${isAdmin ? "" : "justify-end"}`}>
                      <span>
                        {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                      {!isAdmin && (
                        <span>{m.isRead ? "✓✓ Read" : "✓ Sent"}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick FAQ Chips */}
          <div className="px-3 py-1.5 bg-slate-100 border-t border-slate-200 overflow-x-auto whitespace-nowrap flex gap-1.5 text-[10px] shrink-0 scrollbar-none">
            <button
              type="button"
              onClick={() => handleQuickQuestion("What is the status of my booking?")}
              className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold"
            >
              Repair status?
            </button>
            <button
              type="button"
              onClick={() => handleQuickQuestion("When will the pickup technician arrive?")}
              className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold"
            >
              Pickup arrival?
            </button>
            <button
              type="button"
              onClick={() => handleQuickQuestion("I have a question about the pickup fee refund.")}
              className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold"
            >
              Pickup fee refund?
            </button>
          </div>

          {/* Message Input Box */}
          <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0">
            <input
              type="text"
              placeholder="Type message to admin..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#155EEF] text-[#101828]"
            />
            <button
              type="submit"
              disabled={sending || !newMessage.trim()}
              className="p-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white disabled:opacity-50 transition-all shadow-xs shrink-0 flex items-center justify-center"
              title="Send message"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>
      )}

      {/* Floating Pill / Launcher Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) {
            setShowNotificationToast(false);
          }
        }}
        className="relative group flex items-center gap-2.5 px-4 py-3 rounded-full bg-[#101828] hover:bg-black text-white shadow-xl hover:shadow-2xl transition-all duration-200 active:scale-95 border border-slate-700"
      >
        <div className="relative">
          <MessageSquare className="w-5 h-5 text-blue-400 group-hover:scale-110 transition-transform" />
          {unreadCount > 0 && (
            <span className="absolute -top-2 -right-2.5 w-5 h-5 rounded-full bg-red-600 text-white font-black text-[11px] flex items-center justify-center border-2 border-[#101828] animate-bounce">
              {unreadCount}
            </span>
          )}
        </div>
        <span className="font-bold text-xs">Chat with Support</span>
        {unreadCount > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-red-500/20 text-red-300 text-[10px] font-bold">
            {unreadCount} new
          </span>
        )}
      </button>
    </div>
  );
}
