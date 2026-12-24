import { NextResponse } from "next/server";
import { getAuthenticatedCustomer } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { readBody, optText, optEmail, apiError } from "@/lib/validate";

export async function PATCH(req: Request) {
  try {
    const session = await getAuthenticatedCustomer();
    if (!session?.customerId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await readBody(req);
    const data: { name?: string; email?: string } = {};
    const name = optText(body.name, "Name", 80);
    const email = optEmail(body.email);
    if (name) data.name = name;
    if (email) data.email = email;
    const updated = await prisma.customer.update({
      where: { id: session.customerId },
      data,
    });

    return NextResponse.json({ success: true, customer: updated });
  } catch (error: any) {
    return apiError(error, "Failed to update profile.");
  }
}
