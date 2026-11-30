"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { formatINR, formatDate } from "@/lib/utils";
import {
  MessageSquare,
  Search,
  Send,
  Loader2,
  Phone,
  ExternalLink,
  CheckCircle2,
  Clock,
  ShieldCheck,
  User,
  Wrench,
  Sparkles,
  RefreshCw,
  Copy,
} from "lucide-react";

export default function AdminChatPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#155EEF] mx-auto" />
          <p className="text-xs text-slate-500 mt-2">Loading Customer Chat Hub...</p>
        </div>
      }
    >
      <AdminChatContent />
    </Suspense>
  );
}

function AdminChatContent() {
  const searchParams = useSearchParams();
  const initialCustomerId = searchParams.get("customerId") || "";
  const initialBookingId = searchParams.get("bookingId") || "";

  const [conversations, setConversations] = useState<any[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(initialCustomerId);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);

  const [messages, setMessages] = useState<any[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch list of customer conversations
  const fetchConversations = async () => {
    try {
      const res = await fetch(`/api/chat/conversations?search=${encodeURIComponent(search)}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.conversations)) {
        setConversations(data.conversations);

        // Auto-select first conversation or initial customer
        if (!selectedCustomerId && data.conversations.length > 0) {
          const first = data.conversations[0];
          setSelectedCustomerId(first.customer.id);
          setSelectedCustomer(first.customer);
        } else if (selectedCustomerId) {
          const match = data.conversations.find((c: any) => c.customer.id === selectedCustomerId);
          if (match) setSelectedCustomer(match.customer);
        }
      }
    } catch (e) {
      console.error("Failed to fetch conversations:", e);
    } finally {
      setLoadingConversations(false);
    }
  };

  useEffect(() => {
    fetchConversations();
    const interval = setInterval(fetchConversations, 6000);
    return () => clearInterval(interval);
  }, [search]);

  // Fetch messages for selected customer
  const fetchMessages = async (custId: string, markRead = true) => {
    if (!custId) return;
    try {
      const res = await fetch(`/api/chat/messages?customerId=${custId}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.messages)) {
        setMessages(data.messages);

        if (markRead) {
          fetch("/api/chat/read", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ customerId: custId, reader: "ADMIN" }),
          }).catch(() => {});
        }
      }
    } catch (e) {
      console.error("Failed to fetch messages:", e);
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    if (selectedCustomerId) {
      setLoadingMessages(true);
      fetchMessages(selectedCustomerId, true);

      const interval = setInterval(() => {
        fetchMessages(selectedCustomerId, true);
      }, 3500);

      return () => clearInterval(interval);
    }
  }, [selectedCustomerId]);

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSelectCustomer = (c: any) => {
    setSelectedCustomerId(c.customer.id);
    setSelectedCustomer(c.customer);
    setLoadingMessages(true);
    fetchMessages(c.customer.id, true);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newMessage.trim() || sending || !selectedCustomerId) return;

    const text = newMessage.trim();
    setNewMessage("");
    setSending(true);

    try {
      const res = await fetch("/api/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: selectedCustomerId,
          senderName: "Mustafa (Admin Support)",
          senderType: "ADMIN",
          message: text,
          bookingId: initialBookingId || undefined,
        }),
      });

      const data = await res.json();
      if (data.success && data.message) {
        setMessages((prev) => [...prev, data.message]);
        fetchConversations();
      }
    } catch (err) {
      console.error("Failed to send message:", err);
    } finally {
      setSending(false);
    }
  };

  const handleQuickReply = (text: string) => {
    setNewMessage(text);
  };

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eff4ff] text-[#155EEF] font-bold text-xs uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            Mustafa Mobile • Customer Messaging Console
          </div>
          <h1 className="text-2xl font-black text-[#101828] tracking-tight">
            Live Customer Chat & Notifications
          </h1>
          <p className="text-xs text-[#667085]">
            Chat in real-time with customers regarding repairs, pickup dispatch, quotation approval, and refunds.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            fetchConversations();
            if (selectedCustomerId) fetchMessages(selectedCustomerId);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 self-start sm:self-auto shadow-2xs"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Main 2-Column Chat Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-220px)] min-h-[550px] bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {/* ================= LEFT COLUMN: CONVERSATIONS LIST (4 Cols) ================= */}
        <div className="lg:col-span-4 border-r border-slate-200 flex flex-col h-full bg-slate-50/50">
          {/* Search Header */}
          <div className="p-3.5 border-b border-slate-200 bg-white space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black text-[#101828] uppercase tracking-wider">
                Conversations ({conversations.length})
              </span>
              <span className="text-[10px] font-bold text-[#155EEF] bg-[#eff4ff] px-2 py-0.5 rounded-full">
                Active Inquiries
              </span>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search by customer name or phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
              />
            </div>
          </div>

          {/* Conversations Scroll Area */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loadingConversations ? (
              <div className="p-8 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#155EEF] mx-auto" />
                <p className="text-xs text-slate-400 mt-2">Loading customer threads...</p>
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center text-slate-400 space-y-2">
                <MessageSquare className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs font-bold text-slate-600">No conversations yet</p>
                <p className="text-[11px]">Customers messaging via the website chatbox will appear here.</p>
              </div>
            ) : (
              conversations.map((c) => {
                const isSelected = c.customer.id === selectedCustomerId;
                return (
                  <div
                    key={c.customer.id}
                    onClick={() => handleSelectCustomer(c)}
                    className={`p-3.5 transition-all cursor-pointer flex items-start gap-3 ${
                      isSelected
                        ? "bg-[#eff4ff] border-l-4 border-l-[#155EEF]"
                        : "hover:bg-white bg-transparent"
                    }`}
                  >
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#155EEF] to-blue-400 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-2xs">
                      {c.customer.name ? c.customer.name.slice(0, 2).toUpperCase() : "CU"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-xs text-[#101828] truncate">
                          {c.customer.name || "Customer"}
                        </h4>
                        {c.lastMessage && (
                          <span className="text-[10px] text-slate-400">
                            {new Date(c.lastMessage.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-slate-500">+91 {c.customer.phone}</p>

                      {/* Snippet */}
                      <p className="text-xs text-slate-600 truncate mt-0.5">
                        {c.lastMessage ? (
                          <span>
                            {c.lastMessage.senderType === "ADMIN" ? (
                              <strong className="text-[#155EEF]">You: </strong>
                            ) : null}
                            {c.lastMessage.message}
                          </span>
                        ) : c.latestBooking ? (
                          <span className="italic text-slate-400">
                            Booking #{c.latestBooking.bookingNumber} • {c.latestBooking.brand} {c.latestBooking.model}
                          </span>
                        ) : (
                          <span className="italic text-slate-400">New customer thread</span>
                        )}
                      </p>
                    </div>

                    {/* Unread badge */}
                    {c.unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-red-600 text-white animate-pulse">
                        {c.unreadCount}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ================= RIGHT COLUMN: ACTIVE CONVERSATION (8 Cols) ================= */}
        <div className="lg:col-span-8 flex flex-col h-full bg-white">
          {selectedCustomer ? (
            <>
              {/* Active Conversation Header */}
              <div className="p-4 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white shadow-2xs">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#101828] text-white flex items-center justify-center font-black text-sm shadow-xs">
                    {selectedCustomer.name ? selectedCustomer.name.slice(0, 2).toUpperCase() : "CU"}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-black text-sm text-[#101828] leading-tight">
                        {selectedCustomer.name}
                      </h3>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Online Customer
                      </span>
                    </div>
                    <p className="text-xs font-mono text-slate-500 mt-0.5">
                      Phone: <strong>+91 {selectedCustomer.phone}</strong>
                      {selectedCustomer.email ? ` • ${selectedCustomer.email}` : ""}
                    </p>
                  </div>
                </div>

                {/* Quick actions for Owner */}
                <div className="flex items-center gap-2">
                  <a
                    href={`https://wa.me/91${selectedCustomer.phone.replace(/\D/g, "").slice(-10)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-xs flex items-center gap-1.5 transition-colors"
                    title="Open in WhatsApp"
                  >
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={`tel:+91${selectedCustomer.phone.replace(/\D/g, "").slice(-10)}`}
                    className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5"
                    title="Call Customer"
                  >
                    <Phone className="w-3.5 h-3.5 text-blue-600" />
                    <span>Call</span>
                  </a>
                </div>
              </div>

              {/* Message Stream */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5 bg-[#f8fafc] text-xs">
                {loadingMessages ? (
                  <div className="p-12 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#155EEF] mx-auto" />
                    <p className="text-xs text-slate-400 mt-2">Loading message history...</p>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-16 text-center text-slate-400 space-y-2 max-w-sm mx-auto">
                    <MessageSquare className="w-10 h-10 mx-auto text-slate-300" />
                    <h4 className="font-bold text-sm text-[#101828]">No messages yet in this thread</h4>
                    <p className="text-xs">
                      Send a message below. The customer will immediately receive an in-app notification in their account chatbox!
                    </p>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isAdmin = m.senderType === "ADMIN";
                    return (
                      <div
                        key={m.id}
                        className={`flex items-start gap-2.5 ${
                          isAdmin ? "max-w-[80%] ml-auto flex-row-reverse" : "max-w-[80%]"
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5 shadow-2xs ${
                            isAdmin
                              ? "bg-[#101828] text-white"
                              : "bg-blue-600 text-white"
                          }`}
                        >
                          {isAdmin ? "MM" : "CU"}
                        </div>

                        <div className="space-y-1">
                          <div
                            className={`p-3.5 rounded-2xl shadow-2xs leading-relaxed ${
                              isAdmin
                                ? "bg-[#155EEF] text-white rounded-tr-xs"
                                : "bg-white border border-slate-200 text-[#101828] rounded-tl-xs"
                            }`}
                          >
                            <p className="font-bold text-[10px] mb-1 opacity-80">
                              {isAdmin ? "Mustafa (Admin)" : m.senderName || selectedCustomer.name}
                            </p>
                            <p className="whitespace-pre-wrap text-xs">{m.message}</p>
                          </div>
                          <div
                            className={`flex items-center gap-1.5 px-1 text-[10px] text-slate-400 ${
                              isAdmin ? "justify-end" : ""
                            }`}
                          >
                            <span>
                              {new Date(m.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                            {isAdmin && (
                              <span>{m.isRead ? "✓✓ Customer Read" : "✓ Sent to Customer"}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Response Suggestion Chips for Admin */}
              <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap text-[11px] shrink-0">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                  Quick Replies:
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickReply("Hello! Our technician has been assigned and is on the way for your doorstep pickup.")
                  }
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-[#155EEF] text-slate-700 font-semibold text-[11px]"
                >
                  Pickup on the way
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickReply("Your mobile device has safely arrived at our Mustafa Mobiles shop workbench.")
                  }
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-[#155EEF] text-slate-700 font-semibold text-[11px]"
                >
                  Device arrived at shop
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickReply("Diagnostics complete. We have sent the repair quotation for your review and approval.")
                  }
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-[#155EEF] text-slate-700 font-semibold text-[11px]"
                >
                  Quotation sent
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickReply("Great news! Your device repair has been completed and tested. Ready for return delivery.")
                  }
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-[#155EEF] text-slate-700 font-semibold text-[11px]"
                >
                  Repair completed
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickReply("Your pickup fee refund has been processed back to your original payment UPI.")
                  }
                  className="px-2.5 py-1 rounded-full bg-white border border-slate-200 hover:border-[#155EEF] text-slate-700 font-semibold text-[11px]"
                >
                  Pickup fee refunded
                </button>
              </div>

              {/* Message Composer */}
              <form
                onSubmit={handleSendMessage}
                className="p-3.5 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
              >
                <input
                  type="text"
                  placeholder={`Type a message to ${selectedCustomer.name}... (Notifies customer account)`}
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-xs text-[#101828] focus:outline-none focus:ring-2 focus:ring-[#155EEF]"
                />
                <button
                  type="submit"
                  disabled={sending || !newMessage.trim()}
                  className="px-5 py-2.5 rounded-xl bg-[#155EEF] hover:bg-[#0040C1] text-white font-bold text-xs shadow-xs disabled:opacity-50 flex items-center gap-2 shrink-0 transition-all"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 space-y-3">
              <MessageSquare className="w-12 h-12 text-slate-300" />
              <h3 className="font-bold text-base text-[#101828]">Select a Customer Conversation</h3>
              <p className="text-xs max-w-sm text-slate-500">
                Choose a customer from the left list to start live chat assistance.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
