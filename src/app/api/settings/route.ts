import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { BadInput, readBody, text, optText, num, optEmail, optUrl, apiError } from "@/lib/validate";

// Gateway secrets never leave the server; bank numbers are for the admin screen only
function forClient(settings: any, isAdmin: boolean) {
  const { razorpayKeySecret, cashfreeSecretKey, ...safe } = settings;
  if (isAdmin) return safe;
  const { bankAccountNumber, bankIfsc, bankBranch, cashfreeAppId, ...pub } = safe;
  return pub;
}

export async function GET() {
  try {
    let settings = await prisma.businessSettings.findFirst({
      where: { id: "default" },
    });

    if (!settings) {
      // the schema defaults hold the Trichy shop details
      settings = await prisma.businessSettings.create({ data: { id: "default" } });
    }

    return NextResponse.json({ settings: forClient(settings, Boolean(await getAuthenticatedAdmin())) });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await readBody(req);
    const data: Record<string, any> = {};
    const has = (key: string) => body[key] !== undefined && body[key] !== null;
    const put = (key: string, read: (value: unknown) => unknown) => {
      if (has(key)) data[key] = read(body[key]);
    };

    for (const [key, label] of [["shopName", "Shop name"], ["address", "Address"], ["contactPhone", "Contact phone"],
      ["whatsappNumber", "WhatsApp number"], ["workingHours", "Working hours"]] as const) {
      put(key, (v) => text(v, label, 500));
    }
    put("latitude", (v) => num(v, "Latitude", { min: -90, max: 90 }));
    put("longitude", (v) => num(v, "Longitude", { min: -180, max: 180 }));
    put("maxServiceRadiusKm", (v) => num(v, "Service radius (KM)", { min: 1, max: 500 }));
    put("pickupFee", (v) => num(v, "Pickup fee", { max: 10_000 }));
    put("baseDeliveryFee", (v) => num(v, "Delivery fee", { max: 10_000 }));
    put("freeDeliveryThreshold", (v) => num(v, "Free delivery amount", { max: 1_000_000 }));
    put("contactEmail", (v) => optEmail(v) || "");
    put("googleMapsUrl", (v) => optUrl(v, "Google Maps link"));
    put("businessUpiId", (v) => {
      const id = text(v, "UPI ID", 100);
      if (!/^[\w.-]{2,}@[a-zA-Z][\w.-]*$/.test(id)) throw new BadInput("Enter a valid UPI ID, like name@bank.");
      return id;
    });
    for (const key of ["paymentGateway", "razorpayKeyId", "cashfreeAppId", "bankAccountName", "bankAccountNumber",
      "bankName", "bankIfsc", "bankBranch", "termsAndConditions", "returnPolicy"]) {
      put(key, (v) => optText(v, key, 3000));
    }
    for (const key of ["isPaymentTestMode", "isStorePickupEnabled"]) put(key, Boolean);
    for (const key of ["razorpayKeySecret", "cashfreeSecretKey"]) if (body[key]) put(key, (v) => text(v, key, 200));

    const updated = await prisma.businessSettings.upsert({
      where: { id: "default" },
      update: data,
      create: { id: "default", ...data },
    });

    return NextResponse.json({ success: true, settings: forClient(updated, true) });
  } catch (error: any) {
    return apiError(error, "Failed to update business settings");
  }
}
