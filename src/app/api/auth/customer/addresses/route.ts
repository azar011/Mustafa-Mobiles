import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedCustomer } from "@/lib/auth";
import { validateServiceDistance } from "@/lib/distance";

/**
 * Validates delivery distance from Mustafa Mobiles shop and, if within
 * the allowed service radius, saves the address to the logged-in customer.
 */
export async function POST(req: Request) {
  try {
    const customerSession = await getAuthenticatedCustomer();
    if (!customerSession) {
      return NextResponse.json(
        { error: "Please sign in to save your delivery address." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      label = "Home",
      doorNo = "",
      street = "",
      area = "",
      city = "",
      district = "",
      state = "Tamil Nadu",
      pincode = "",
      landmark = "",
      latitude,
      longitude,
      hasGps,
    } = body;

    if (!doorNo.trim() || !area.trim() || !city.trim() || !pincode.trim()) {
      return NextResponse.json(
        { error: "Please enter Door No, Area, City, and Pincode to check delivery distance." },
        { status: 400 }
      );
    }

    const distanceCheck = await validateServiceDistance({
      latitude: typeof latitude === "number" ? latitude : null,
      longitude: typeof longitude === "number" ? longitude : null,
      hasGps: Boolean(hasGps),
      doorNo: doorNo.trim(),
      street: street.trim(),
      area: area.trim(),
      city: city.trim(),
      pincode: pincode.trim(),
    });

    if (!distanceCheck.allowed) {
      return NextResponse.json({
        success: false,
        allowed: false,
        distance: distanceCheck,
        address: null,
      });
    }

    // Avoid saving duplicate addresses for the same customer
    const existingAddress = await prisma.address.findFirst({
      where: {
        customerId: customerSession.customerId,
        doorNo: { equals: doorNo.trim(), mode: "insensitive" },
        area: { equals: area.trim(), mode: "insensitive" },
        pincode: pincode.trim(),
      },
    });

    const savedAddress =
      existingAddress ||
      (await prisma.address.create({
        data: {
          customerId: customerSession.customerId,
          label: label.trim() || "Home",
          doorNo: doorNo.trim(),
          street: street.trim() || area.trim(),
          area: area.trim(),
          city: city.trim(),
          district: district.trim() || city.trim(),
          state: state.trim() || "Tamil Nadu",
          pincode: pincode.trim(),
          landmark: landmark.trim() || null,
          latitude: distanceCheck.customerLatitude,
          longitude: distanceCheck.customerLongitude,
          formatted: `${doorNo.trim()}, ${street.trim() ? `${street.trim()}, ` : ""}${area.trim()}, ${city.trim()} - ${pincode.trim()}`,
          isDefault: true,
        },
      }));

    return NextResponse.json({
      success: true,
      allowed: true,
      distance: distanceCheck,
      address: savedAddress,
    });
  } catch (error: any) {
    console.error("Customer address save error:", error);
    return NextResponse.json(
      { error: "Failed to verify and save address." },
      { status: 500 }
    );
  }
}
