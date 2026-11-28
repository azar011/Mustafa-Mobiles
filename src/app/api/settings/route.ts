import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/auth";

export async function GET() {
  try {
    let settings = await prisma.businessSettings.findFirst({
      where: { id: "default" },
    });

    if (!settings) {
      settings = await prisma.businessSettings.create({
        data: {
          id: "default",
          shopName: "Mustafa Mobile",
          address: "53, Moti Bunglow Main Road, Shivaji Nagar, Itawa, Dewas - 455001, Madhya Pradesh, India",
          latitude: 22.9654,
          longitude: 76.0534,
          googleMapsUrl: "https://maps.app.goo.gl/FpQ74kbyTEPokhEh9",
          maxServiceRadiusKm: 20.0,
          pickupFee: 50.0,
          baseDeliveryFee: 40.0,
          freeDeliveryThreshold: 999.0,
          contactPhone: "+91 98260 12345",
          whatsappNumber: "+91 98260 12345",
          contactEmail: "support@mustafamobile.com",
          workingHours: "Mon - Sat: 9:30 AM - 9:00 PM, Sun: 10:00 AM - 7:00 PM",
          paymentGateway: "RAZORPAY",
          isPaymentTestMode: true,
          razorpayKeyId: "rzp_test_mustafamobile",
          isStorePickupEnabled: true,
        },
      });
    }

    return NextResponse.json({ settings });
  } catch (error: any) {
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin(true);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    const updated = await prisma.businessSettings.upsert({
      where: { id: "default" },
      update: {
        shopName: body.shopName,
        address: body.address,
        latitude: body.latitude !== undefined ? Number(body.latitude) : undefined,
        longitude: body.longitude !== undefined ? Number(body.longitude) : undefined,
        googleMapsUrl: body.googleMapsUrl,
        maxServiceRadiusKm: body.maxServiceRadiusKm !== undefined ? Number(body.maxServiceRadiusKm) : undefined,
        pickupFee: body.pickupFee !== undefined ? Number(body.pickupFee) : undefined,
        baseDeliveryFee: body.baseDeliveryFee !== undefined ? Number(body.baseDeliveryFee) : undefined,
        freeDeliveryThreshold: body.freeDeliveryThreshold !== undefined ? Number(body.freeDeliveryThreshold) : undefined,
        contactPhone: body.contactPhone,
        whatsappNumber: body.whatsappNumber,
        contactEmail: body.contactEmail,
        workingHours: body.workingHours,
        paymentGateway: body.paymentGateway,
        isPaymentTestMode: body.isPaymentTestMode !== undefined ? Boolean(body.isPaymentTestMode) : undefined,
        razorpayKeyId: body.razorpayKeyId,
        razorpayKeySecret: body.razorpayKeySecret,
        cashfreeAppId: body.cashfreeAppId,
        cashfreeSecretKey: body.cashfreeSecretKey,
        bankAccountName: body.bankAccountName,
        bankAccountNumber: body.bankAccountNumber,
        bankName: body.bankName,
        bankIfsc: body.bankIfsc,
        bankBranch: body.bankBranch,
        businessUpiId: body.businessUpiId,
        isStorePickupEnabled: body.isStorePickupEnabled !== undefined ? Boolean(body.isStorePickupEnabled) : undefined,
        termsAndConditions: body.termsAndConditions,
        returnPolicy: body.returnPolicy,
      },
      create: {
        id: "default",
        ...body,
      },
    });

    return NextResponse.json({ success: true, settings: updated });
  } catch (error: any) {
    console.error("Update settings error:", error);
    return NextResponse.json({ error: "Failed to update business settings" }, { status: 500 });
  }
}
