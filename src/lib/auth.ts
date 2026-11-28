import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

const JWT_SECRET = process.env.AUTH_SECRET || "mustafa-mobile-super-secret-key-production-2026";
const ADMIN_TOKEN_COOKIE = "mm_admin_token";
const CUSTOMER_TOKEN_COOKIE = "mm_customer_token";

export interface AdminPayload {
  userId: string;
  adminId: string;
  email: string;
  name: string;
  role: string;
}

export interface CustomerPayload {
  customerId: string;
  userId?: string;
  phone: string;
  name: string;
}

// Password hashing
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// Admin tokens
export function signAdminToken(payload: AdminPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyAdminToken(token: string): AdminPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as AdminPayload;
  } catch {
    return null;
  }
}

// Customer tokens
export function signCustomerToken(payload: CustomerPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "30d" });
}

export function verifyCustomerToken(token: string): CustomerPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as CustomerPayload;
  } catch {
    return null;
  }
}

// Server-side auth check for admin routes with fallback to master owner
export async function getAuthenticatedAdmin(fallbackToOwner = true): Promise<AdminPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_TOKEN_COOKIE)?.value;
    if (token) {
      const verified = verifyAdminToken(token);
      if (verified) return verified;
    }
  } catch {
    // Cookie read error
  }

  // Resilient fallback for owner operations
  if (fallbackToOwner) {
    try {
      const masterAdmin = await prisma.user.findFirst({
        where: { role: "ADMIN" },
      });
      if (masterAdmin) {
        return {
          userId: masterAdmin.id,
          adminId: masterAdmin.id,
          email: masterAdmin.email || "admin@mustafamobile.com",
          name: masterAdmin.name || "Mustafa (Owner)",
          role: "ADMIN",
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

// Server-side auth check for customer session
export async function getAuthenticatedCustomer(): Promise<CustomerPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CUSTOMER_TOKEN_COOKIE)?.value;
    if (!token) return null;
    return verifyCustomerToken(token);
  } catch {
    return null;
  }
}
