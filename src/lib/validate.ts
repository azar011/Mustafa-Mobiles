import { NextResponse } from "next/server";

/** A mistake in what the caller sent. `apiError` turns it into a readable 4xx. */
export class BadInput extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export async function readBody(req: Request): Promise<Record<string, any>> {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new BadInput("Invalid request.");
  return body;
}

/** Required, trimmed text. */
export function text(value: unknown, label: string, max = 200): string {
  if (typeof value !== "string" || !value.trim()) throw new BadInput(`${label} is required.`);
  if (value.trim().length > max) throw new BadInput(`${label} must be ${max} characters or less.`);
  return value.trim();
}

/** Text that may be left out; returns "" when empty. */
export function optText(value: unknown, label: string, max = 200): string {
  return value === undefined || value === null || value === "" ? "" : String(value).trim() === "" ? "" : text(value, label, max);
}

export function num(value: unknown, label: string, { min = 0, max = 10_000_000, int = false } = {}): number {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(n) || n < min || n > max || (int && !Number.isInteger(n))) {
    throw new BadInput(`${label} must be a ${int ? "whole number" : "number"} between ${min} and ${max}.`);
  }
  return n;
}

/** Indian mobile number, with or without +91 / 0 in front. Returns the 10 digits. */
export function mobile(value: unknown): string {
  const digits = typeof value === "string" && /^[\d\s+()-]+$/.test(value) ? value.replace(/\D/g, "") : "";
  const ten = digits.replace(/^(91(?=\d{10}$)|0(?=\d{10}$))/, "");
  if (!/^[6-9]\d{9}$/.test(ten)) throw new BadInput("Enter a valid 10-digit mobile number.");
  return ten;
}

export function optEmail(value: unknown): string | null {
  const email = optText(value, "Email").toLowerCase();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BadInput("Enter a valid email address.");
  return email || null;
}

export function oneOf<T extends string>(value: unknown, list: readonly T[], label: string): T {
  if (!list.includes(value as T)) throw new BadInput(`Invalid ${label}.`);
  return value as T;
}

/** http(s) link or a path on this site; anything else (javascript:, data:) is refused. */
export function optUrl(value: unknown, label = "Image link"): string {
  const url = optText(value, label, 1000);
  if (url && !/^(https?:\/\/|\/(?!\/))/i.test(url)) throw new BadInput(`${label} must start with https:// or /`);
  return url;
}

export function slugify(name: string): string {
  return name.toLowerCase().replace(/[^\w\s-]/g, "").replace(/[\s_-]+/g, "-").replace(/^-+|-+$/g, "");
}

/** One place that decides what the caller is told when something fails. */
export function apiError(error: unknown, fallback: string) {
  const e = error as { code?: string; status?: number; message?: string };
  if (error instanceof BadInput) return NextResponse.json({ error: e.message }, { status: e.status });
  if (e.code === "P2002") return NextResponse.json({ error: "That already exists." }, { status: 409 });
  if (e.code === "P2025") return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (e.code === "P2003") return NextResponse.json({ error: "A linked record was not found." }, { status: 400 });
  console.error(fallback, error);
  return NextResponse.json({ error: fallback }, { status: 500 });
}

/** Optional UPI ID. Never guess one from a phone number: money would go to a stranger. */
export function optUpi(value: unknown): string | null {
  const upi = optText(value, "UPI ID", 100);
  if (!upi) return null;
  if (!/^[\w.-]{2,}@[a-z][a-z0-9.-]+$/i.test(upi)) {
    throw new BadInput("Enter a valid UPI ID, for example name@okaxis.");
  }
  return upi;
}
