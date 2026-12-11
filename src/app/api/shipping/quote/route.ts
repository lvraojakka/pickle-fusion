
import { createHash, createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { shiprocket } from "@/lib/shipping/shiprocket";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type QuoteItem = {
  slug: string;
  weight: string;
  quantity: number;
};

function parseItems(value: unknown): QuoteItem[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 100) {
    return null;
  }

  const validWeights = new Set(["250g", "500g", "1kg"]);
  const items: QuoteItem[] = [];

  for (const item of value) {
    if (
      !item ||
      typeof item.slug !== "string" ||
      !/^[a-zA-Z0-9_-]{1,150}$/.test(item.slug) ||
      typeof item.weight !== "string" ||
      !validWeights.has(item.weight) ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 100
    ) {
      return null;
    }

    items.push({
      slug: item.slug,
      weight: item.weight,
      quantity: item.quantity,
    });
  }

  return items;
}

function itemWeightKg(items: QuoteItem[]) {
  const grams: Record<string, number> = {
    "250g": 250,
    "500g": 500,
    "1kg": 1000,
  };

  // Product weight plus 100g packaging.
  const totalGrams =
    items.reduce(
      (sum, item) => sum + grams[item.weight] * item.quantity,
      0,
    ) + 100;

  return Math.max(0.1, totalGrams / 1000);
}

function shippingFingerprint(pincode: string, items: QuoteItem[]) {
  const normalizedItems = items
    .map(({ slug, weight, quantity }) => ({ slug, weight, quantity }))
    .sort(
      (a, b) =>
        a.slug.localeCompare(b.slug) ||
        a.weight.localeCompare(b.weight) ||
        a.quantity - b.quantity,
    );

  return createHash("sha256")
    .update(JSON.stringify({ pincode, items: normalizedItems }))
    .digest("hex");
}

function normalizeEstimatedDays(value: unknown): number | null {
  const days =
    typeof value === "number" || typeof value === "string"
      ? Number(value)
      : NaN;

  if (!Number.isSafeInteger(days) || days < 0 || days > 90) {
    return null;
  }

  return days;
}

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 },
      );
    }

    const input = body as Record<string, unknown>;
    const pincode =
      typeof input.pincode === "string" ? input.pincode.trim() : "";

    if (!/^\d{6}$/.test(pincode)) {
      return NextResponse.json(
        { error: "Enter a valid 6-digit delivery PIN code." },
        { status: 400 },
      );
    }

    const items = parseItems(input.items);

    if (!items) {
      return NextResponse.json(
        { error: "Invalid cart items." },
        { status: 400 },
      );
    }

    const secret =
      process.env.ORDER_ACCESS_SECRET ||
      process.env.RAZORPAY_KEY_SECRET;

    if (!secret) {
      console.error("Shipping quote signing secret is not configured.");

      return NextResponse.json(
        { error: "Shipping service is not configured." },
        { status: 503 },
      );
    }

    if (!shiprocket.isConfigured()) {
      return NextResponse.json(
        { error: "Shipping service is not configured." },
        { status: 503 },
      );
    }

    const quote = await shiprocket.quoteRate({
      pickupPincode: "520009",
      deliveryPincode: pincode,
      weightKg: itemWeightKg(items),
    });

    if (
      !Number.isSafeInteger(quote.shippingCharge) ||
      quote.shippingCharge < 0 ||
      quote.shippingCharge > 1_000_000
    ) {
      throw new Error("Invalid shipping rate returned by courier.");
    }

    const estimatedDays = normalizeEstimatedDays(
      quote.estimatedDeliveryDays,
    );

    const fingerprint = shippingFingerprint(pincode, items);
    const expiresAt = Date.now() + 5 * 60 * 1000;

    // Include the delivery estimate in the signed payload.
    const payload = Buffer.from(
      JSON.stringify({
        pincode,
        fingerprint,
        charge: quote.shippingCharge,
        estimatedDays,
        expiresAt,
      }),
    ).toString("base64url");

    const signature = createHmac("sha256", secret)
      .update(payload)
      .digest("hex");

    return NextResponse.json(
      {
        shippingCharge: quote.shippingCharge,
        courier: quote.courierName,
        estimatedDays,
        expiresAt,
        quoteToken: `${payload}.${signature}`,
      },
      {
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    console.error(
      "Shipping quote failed:",
      error instanceof Error ? error.message : "Unknown error",
    );

    return NextResponse.json(
      { error: "Unable to calculate shipping. Please try again." },
      { status: 502 },
    );
  }
}
