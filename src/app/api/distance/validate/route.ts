import { NextResponse } from "next/server";
import { validateServiceDistance } from "@/lib/distance";
import { allowAttempt, clientIp } from "@/lib/rate-limit";
import { readBody, optText, apiError } from "@/lib/validate";

export async function POST(req: Request) {
  try {
    const body = await readBody(req);
    if (!(await allowAttempt(`distance:${clientIp(req)}`, 30, 10))) {
      return NextResponse.json({ error: "Too many checks. Please try again in a few minutes." }, { status: 429 });
    }

    const validation = await validateServiceDistance({
      latitude: typeof body.latitude === "number" ? body.latitude : null,
      longitude: typeof body.longitude === "number" ? body.longitude : null,
      hasGps: Boolean(body.hasGps),
      doorNo: optText(body.doorNo, "doorNo", 60),
      street: optText(body.street, "street", 150),
      area: optText(body.area, "area", 100),
      city: optText(body.city, "city", 80),
      pincode: optText(body.pincode, "pincode", 10),
      address: optText(body.address, "address", 300),
    });

    return NextResponse.json(validation);
  } catch (error: any) {
    return apiError(error, "Failed to calculate distance to Mustafa Mobile");
  }
}
