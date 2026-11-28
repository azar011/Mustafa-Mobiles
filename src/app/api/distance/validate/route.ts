import { NextResponse } from "next/server";
import { validateServiceDistance } from "@/lib/distance";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const validation = await validateServiceDistance({
      latitude: typeof body.latitude === "number" ? body.latitude : null,
      longitude: typeof body.longitude === "number" ? body.longitude : null,
      hasGps: Boolean(body.hasGps),
      doorNo: body.doorNo,
      street: body.street,
      area: body.area,
      city: body.city,
      pincode: body.pincode,
      address: body.address,
    });

    return NextResponse.json(validation);
  } catch (error: any) {
    console.error("Distance validation error:", error);
    return NextResponse.json(
      { error: "Failed to calculate distance to Mustafa Mobile" },
      { status: 500 }
    );
  }
}
