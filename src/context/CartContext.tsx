"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ShoppingBag } from "lucide-react";
import { QuickLoginModal } from "@/components/QuickLoginModal";

export interface CartItem {
  productId: string;
  name: string;
  sku: string;
  price: number;
  originalPrice?: number;
  image?: string;
  quantity: number;
  maxStock: number;
}

export interface CartProductInput {
  id: string;
  name: string;
  sku: string;
  sellingPrice: number;
  originalPrice?: number;
  images?: { url: string }[];
  image?: string;
  stock: number;
}

export interface AuthCustomer {
  id: string;
  name: string;
  phone: string;
  email?: string | null;
}

interface PendingAction {
  type: "ADD" | "BUY_NOW";
  product: CartProductInput;
  quantity: number;
}

interface CartContextType {
  items: CartItem[];
  customer: AuthCustomer | null;
  authLoading: boolean;
  isLoginModalOpen: boolean;
  openLoginModal: (subtitle?: string) => void;
  closeLoginModal: () => void;
  refreshAuth: () => Promise<AuthCustomer | null>;
  addToCart: (product: CartProductInput, quantity?: number) => boolean;
  buyNow: (product: CartProductInput, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function getCartStorageKey(customerId: string) {
  return `mm_cart_${customerId}`;
}

function mergeItemIntoCart(
  current: CartItem[],
  product: CartProductInput,
  quantity: number
): CartItem[] {
  const existing = current.find((i) => i.productId === product.id);
  const image = product.images?.[0]?.url || product.image || "";
  if (existing) {
    const newQty = Math.min(existing.quantity + quantity, product.stock);
    return current.map((i) =>
      i.productId === product.id
        ? { ...i, quantity: newQty, maxStock: product.stock }
        : i
    );
  }
  return [
    ...current,
    {
      productId: product.id,
      name: product.name,
      sku: product.sku,
      price: product.sellingPrice,
      originalPrice: product.originalPrice,
      image,
      quantity: Math.min(quantity, product.stock),
      maxStock: product.stock,
    },
  ];
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [items, setItems] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState<AuthCustomer | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginSubtitle, setLoginSubtitle] = useState<string | undefined>(undefined);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const pendingActionRef = useRef<PendingAction | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg(null);
    }, 2600);
  }, []);

  const loadCartForCustomer = useCallback((cust: AuthCustomer | null) => {
    try {
      // Remove legacy shared guest cart key so logged-out sessions never show leftover items
      localStorage.removeItem("mm_cart");
      if (!cust?.id) {
        setItems([]);
        return [];
      }
      const saved = localStorage.getItem(getCartStorageKey(cust.id));
      const parsed: CartItem[] = saved ? JSON.parse(saved) : [];
      setItems(Array.isArray(parsed) ? parsed : []);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      setItems([]);
      return [];
    }
  }, []);

  const refreshAuth = useCallback(async (): Promise<AuthCustomer | null> => {
    try {
      const res = await fetch("/api/auth/customer/me", { cache: "no-store" });
      const data = await res.json();
      const cust: AuthCustomer | null = data?.customer || null;
      setCustomer(cust);
      loadCartForCustomer(cust);
      return cust;
    } catch {
      setCustomer(null);
      setItems([]);
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, [loadCartForCustomer]);

  useEffect(() => {
    refreshAuth();
    const onAuthChanged = () => {
      refreshAuth();
    };
    window.addEventListener("mm-auth-changed", onAuthChanged);
    return () => {
      window.removeEventListener("mm-auth-changed", onAuthChanged);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [refreshAuth]);

  // Persist items exclusively to the logged-in customer's cart key
  const persistItems = useCallback((customerId: string, nextItems: CartItem[]) => {
    try {
      localStorage.setItem(getCartStorageKey(customerId), JSON.stringify(nextItems));
    } catch (e) {
      console.warn("Failed to save cart to storage", e);
    }
  }, []);

  const openLoginModal = useCallback((subtitle?: string) => {
    setLoginSubtitle(subtitle);
    setIsLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    pendingActionRef.current = null;
    setIsLoginModalOpen(false);
  }, []);

  const addToCart = useCallback(
    (product: CartProductInput, quantity = 1): boolean => {
      if (!customer) {
        pendingActionRef.current = { type: "ADD", product, quantity };
        setLoginSubtitle(
          `Sign in with your mobile number to add "${product.name}" to your cart.`
        );
        setIsLoginModalOpen(true);
        return false;
      }

      setItems((prev) => {
        const next = mergeItemIntoCart(prev, product, quantity);
        persistItems(customer.id, next);
        return next;
      });
      showToast(`Added "${product.name}" to cart`);
      return true;
    },
    [customer, persistItems, showToast]
  );

  const buyNow = useCallback(
    (product: CartProductInput, quantity = 1) => {
      if (!customer) {
        pendingActionRef.current = { type: "BUY_NOW", product, quantity };
        setLoginSubtitle(
          `Sign in with your mobile number to buy "${product.name}".`
        );
        setIsLoginModalOpen(true);
        return;
      }

      setItems((prev) => {
        const next = mergeItemIntoCart(prev, product, quantity);
        persistItems(customer.id, next);
        return next;
      });
      router.push("/cart");
    },
    [customer, persistItems, router]
  );

  const handleQuickLoginSuccess = useCallback(async () => {
    const cust = await refreshAuth();
    setIsLoginModalOpen(false);

    const pending = pendingActionRef.current;
    pendingActionRef.current = null;

    if (cust && pending) {
      const existing = loadCartForCustomer(cust);
      const next = mergeItemIntoCart(existing, pending.product, pending.quantity);
      setItems(next);
      persistItems(cust.id, next);
      showToast(`Signed in & added "${pending.product.name}" to cart`);
      if (pending.type === "BUY_NOW") {
        router.push("/cart");
      }
    } else if (cust) {
      showToast(`Welcome back, ${cust.name}!`);
    }
  }, [loadCartForCustomer, persistItems, refreshAuth, router, showToast]);

  const removeFromCart = useCallback(
    (productId: string) => {
      if (!customer) return;
      setItems((prev) => {
        const next = prev.filter((i) => i.productId !== productId);
        persistItems(customer.id, next);
        return next;
      });
    },
    [customer, persistItems]
  );

  const updateQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (!customer) return;
      if (quantity <= 0) {
        removeFromCart(productId);
        return;
      }
      setItems((prev) => {
        const next = prev.map((i) =>
          i.productId === productId
            ? { ...i, quantity: Math.min(quantity, i.maxStock) }
            : i
        );
        persistItems(customer.id, next);
        return next;
      });
    },
    [customer, persistItems, removeFromCart]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    if (customer) {
      persistItems(customer.id, []);
    }
  }, [customer, persistItems]);

  const totalItems = customer
    ? items.reduce((sum, item) => sum + item.quantity, 0)
    : 0;
  const subtotal = customer
    ? items.reduce((sum, item) => sum + item.price * item.quantity, 0)
    : 0;

  return (
    <CartContext.Provider
      value={{
        items: customer ? items : [],
        customer,
        authLoading,
        isLoginModalOpen,
        openLoginModal,
        closeLoginModal,
        refreshAuth,
        addToCart,
        buyNow,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal,
      }}
    >
      {children}

      <QuickLoginModal
        isOpen={isLoginModalOpen}
        onClose={closeLoginModal}
        onSuccess={handleQuickLoginSuccess}
        subtitle={loginSubtitle}
      />

      {toastMsg && (
        <div className="fixed top-20 right-4 left-4 sm:left-auto sm:w-auto sm:max-w-sm z-[80] bg-[#101828] text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 flex items-center justify-between gap-3 text-xs font-bold animate-in fade-in slide-in-from-top-3 duration-200">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-[#12B76A] shrink-0" />
            <span className="truncate">{toastMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setToastMsg(null);
              router.push("/cart");
            }}
            className="text-blue-400 hover:text-blue-300 whitespace-nowrap flex items-center gap-1 shrink-0"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>View Cart</span>
          </button>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
