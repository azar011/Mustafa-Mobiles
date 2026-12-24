import crypto from "crypto";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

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
  pinTag: string;
}

// No default: a secret written in the code would let anyone forge a session
function jwtSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET environment variable is not set");
  return secret;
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
  return jwt.sign(payload, jwtSecret(), { expiresIn: "7d" });
}

export function verifyAdminToken(token: string): AdminPayload | null {
  try {
    const payload = jwt.verify(token, jwtSecret()) as AdminPayload;
    // Customer tokens are signed with the same secret, so the role must be checked
    return payload.role === "ADMIN" ? payload : null;
  } catch {
    return null;
  }
}

// Changes whenever the PIN changes, so a PIN reset signs out every older session
export function pinTag(passwordHash: string): string {
  return crypto.createHash("sha256").update(passwordHash).digest("hex").slice(0, 16);
}

// Customer tokens
export function signCustomerToken(payload: CustomerPayload): string {
  return jwt.sign(payload, jwtSecret(), { expiresIn: "30d" });
}

export function verifyCustomerToken(token: string): CustomerPayload | null {
  try {
    return jwt.verify(token, jwtSecret()) as CustomerPayload;
  } catch {
    return null;
  }
}

// Server-side auth check for admin routes
export async function getAuthenticatedAdmin(): Promise<AdminPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(ADMIN_TOKEN_COOKIE)?.value;
    if (!token) return null;
    return verifyAdminToken(token);
  } catch {
    return null;
  }
}

// True when the caller is signed in as this customer, or supplies their full 10-digit number
export async function isCustomerOwner(
  customer: { id: string; phone: string },
  phone?: unknown
): Promise<boolean> {
  const session = await getAuthenticatedCustomer();
  if (session?.customerId === customer.id) return true;
  const digits = typeof phone === "string" ? phone.replace(/\D/g, "").slice(-10) : "";
  return digits.length === 10 && customer.phone.replace(/\D/g, "").slice(-10) === digits;
}

// Server-side auth check for customer session
export async function getAuthenticatedCustomer(): Promise<CustomerPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CUSTOMER_TOKEN_COOKIE)?.value;
    if (!token) return null;
    const session = verifyCustomerToken(token);
    if (!session?.customerId) return null;
    const user = await prisma.user.findFirst({
      where: { customerProfile: { id: session.customerId } },
      select: { passwordHash: true },
    });
    return user?.passwordHash && pinTag(user.passwordHash) === session.pinTag ? session : null;
  } catch {
    return null;
  }
}
