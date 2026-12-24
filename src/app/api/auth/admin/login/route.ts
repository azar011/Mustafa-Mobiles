import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { allowAttempt, clientIp, clearAttempts } from "@/lib/rate-limit";
import { verifyPassword, signAdminToken } from "@/lib/auth";
import { readBody, apiError } from "@/lib/validate";

export async function POST(req: Request) {
  try {
    const { email, password } = await readBody(req);

    if (typeof email !== "string" || typeof password !== "string" || !email || !password || password.length > 200) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const limitKey = `admin-login:${clientIp(req)}`;
    if (!(await allowAttempt(limitKey, 5, 15))) {
      return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
    }

    const user = await prisma.user.findFirst({
      where: { email: email.toLowerCase().trim() },
      include: { adminProfile: true },
    });

    if (!user || user.role !== "ADMIN" || !user.passwordHash) {
      return NextResponse.json(
        { error: "Invalid admin credentials" },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(password, user.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: "Invalid admin credentials" },
        { status: 401 }
      );
    }

    await clearAttempts(limitKey);

    const token = signAdminToken({
      userId: user.id,
      adminId: user.adminProfile?.id || "",
      email: user.email || "",
      name: user.name,
      role: user.role,
    });

    const response = NextResponse.json({
      success: true,
      admin: {
        id: user.id,
        name: user.name,
        email: user.email,
        designation: user.adminProfile?.designation || "Administrator",
      },
    });

    response.cookies.set("mm_admin_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return response;
  } catch (error: any) {
    return apiError(error, "Internal server error during authentication");
  }
}
