import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedCustomer } from "@/lib/auth";
import { validateServiceDistance } from "@/lib/distance";
import { BadInput, readBody, optText, apiError } from "@/lib/validate";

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

    const body = await readBody(req);
    const { latitude, longitude, hasGps } = body;
    const doorNo = optText(body.doorNo, "Door number", 60);
    const street = optText(body.street, "Street", 150);
    const area = optText(body.area, "Area", 100);
    const city = optText(body.city, "City", 80);
    const district = optText(body.district, "District", 80);
    const state = optText(body.state, "State", 80) || "Tamil Nadu";
    const pincode = optText(body.pincode, "Pincode", 10);
    const landmark = optText(body.landmark, "Landmark", 150);
    const label = optText(body.label, "Label", 30) || "Home";

    if (!doorNo || !area || !city || !pincode) {
      throw new BadInput("Please enter Door No, Area, City, and Pincode to check delivery distance.");
    }
    if (!/^\d{6}$/.test(pincode)) throw new BadInput("Enter a 6-digit pincode.");

    const distanceCheck = await validateServiceDistance({
      latitude: typeof latitude === "number" ? latitude : null,
      longitude: typeof longitude === "number" ? longitude : null,
      hasGps: Boolean(hasGps),
      doorNo: doorNo,
      street: street,
      area: area,
      city: city,
      pincode: pincode,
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
        doorNo: { equals: doorNo, mode: "insensitive" },
        area: { equals: area, mode: "insensitive" },
        pincode: pincode,
      },
    });

    const savedAddress =
      existingAddress ||
      (await prisma.address.create({
        data: {
          customerId: customerSession.customerId,
          label: label || "Home",
          doorNo: doorNo,
          street: street || area,
          area: area,
          city: city,
          district: district || city,
          state: state || "Tamil Nadu",
          pincode: pincode,
          landmark: landmark || null,
          latitude: distanceCheck.customerLatitude,
          longitude: distanceCheck.customerLongitude,
          formatted: `${doorNo}, ${street ? `${street}, ` : ""}${area}, ${city} - ${pincode}`,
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
    return apiError(error, "Failed to verify and save address.");
  }
}
