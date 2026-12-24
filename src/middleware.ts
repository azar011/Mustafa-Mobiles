import { NextRequest, NextResponse } from "next/server";

// One line per API request in the host's logs. No query string or body: they carry phone numbers.
export function middleware(req: NextRequest) {
  const id = crypto.randomUUID();
  console.log(JSON.stringify({ level: "info", id, method: req.method, path: req.nextUrl.pathname, at: new Date().toISOString() }));
  const res = NextResponse.next();
  res.headers.set("x-request-id", id);
  return res;
}

export const config = { matcher: "/api/:path*" };
