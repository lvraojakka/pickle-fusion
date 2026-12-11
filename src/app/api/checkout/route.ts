
import {
  createHmac,
  randomUUID,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

import {
  checkoutFingerprint,
  clientAddressForRateLimit,
  isValidIdempotencyKey,
  parseCheckoutInput,
} from "@/lib/payments/checkout";
import { randomOrderNumber, signOrderAccess } from "@/lib/payments/crypto";
import { createRazorpayOrder } from "@/lib/payments/razorpay";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ShippingQuote = {
  pincode: string;
  fingerprint: string;
  charge: number;
  estimatedDays: number | null;
  expiresAt: number;
};

type CheckoutResult = {
  id: string;
  order_number: string;
  subtotal: number;
  shipping: number;
  total: number;
  razorpay_order_id: string | null;
  payment_status: string;
  status: string;
  existing: boolean;
};

function adminDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) return null;

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function shippingFingerprint(
  pincode: string,
  items: Array<{ slug: string; weight: string; quantity: number }>,
) {
  const normalized = {
    pincode,
    items: items
      .map(({ slug, weight, quantity }) => ({
        slug,
        weight,
        quantity,
      }))
      .sort(
        (a, b) =>
          a.slug.localeCompare(b.slug) ||
          a.weight.localeCompare(b.weight) ||
          a.quantity - b.quantity,
      ),
  };

  return createHash("sha256").update(JSON.stringify(normalized)).digest("hex");
}

/**
 * Calculates a calendar date using India local time.
 * Returns YYYY-MM-DD for the Supabase date column.
 */
function calculateEstimatedDeliveryDate(days: number): string {
  const now = new Date();

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);

  const indiaDate = new Date(
    Date.UTC(year, month - 1, day + days),
  );

  return [
    indiaDate.getUTCFullYear(),
    String(indiaDate.getUTCMonth() + 1).padStart(2, "0"),
    String(indiaDate.getUTCDate()).padStart(2, "0"),
  ].join("-");
}

function verifyShippingQuote(
  quoteToken: unknown,
  pincode: string,
  items: Array<{ slug: string; weight: string; quantity: number }>,
  secret: string,
): ShippingQuote | null {
  if (typeof quoteToken !== "string" || quoteToken.length > 4096) {
    return null;
  }

  const parts = quoteToken.split(".");
  if (parts.length !== 2) return null;

  const [payload, suppliedSignature] = parts;

  if (!/^[a-f0-9]{64}$/i.test(suppliedSignature)) return null;

  const expectedSignature = createHmac("sha256", secret)
    .update(payload)
    .digest();

  const actualSignature = Buffer.from(suppliedSignature, "hex");

  if (
    actualSignature.length !== expectedSignature.length ||
    !timingSafeEqual(actualSignature, expectedSignature)
  ) {
    return null;
  }

  try {
    const decoded = Buffer.from(payload, "base64url").toString("utf8");
    const quote = JSON.parse(decoded) as Partial<ShippingQuote>;

    const estimatedDays = quote.estimatedDays;

    if (
      quote.pincode !== pincode ||
      quote.fingerprint !== shippingFingerprint(pincode, items) ||
      !Number.isSafeInteger(quote.charge) ||
      (quote.charge as number) < 0 ||
      (quote.charge as number) > 1_000_000 ||
      !Number.isSafeInteger(quote.expiresAt) ||
      (quote.expiresAt as number) <= Date.now() ||
      (quote.expiresAt as number) > Date.now() + 5 * 60 * 1000 + 30_000 ||
      (
        estimatedDays !== undefined &&
        estimatedDays !== null &&
        (
          !Number.isSafeInteger(estimatedDays) ||
          estimatedDays < 0 ||
          estimatedDays > 90
        )
      )
    ) {
      return null;
    }

  
    return {
      pincode: quote.pincode,
      fingerprint: quote.fingerprint,
      charge: quote.charge as number,
      estimatedDays: estimatedDays ?? null,
      expiresAt: quote.expiresAt as number,
    };
  } catch {
    return null;
  }
}

async function getCheckoutUser(request: NextRequest) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!token) {
    return { user: null, error: null };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return {
      user: null,
      error: "Authentication is not configured.",
    };
  }

  const authClient = createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });

  const {
    data: { user },
    error,
  } = await authClient.auth.getUser(token);

  if (error || !user) {
    return {
      user: null,
      error: "Your session is invalid or expired. Please sign in again.",
    };
  }

  return { user, error: null };
}

export async function POST(request: NextRequest) {
  const keyId =
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const accessSecret = process.env.ORDER_ACCESS_SECRET || keySecret;

  if (!keyId || !keySecret || !accessSecret) {
    return NextResponse.json(
      { error: "Online checkout is not configured." },
      { status: 503 },
    );
  }

  const db = adminDb();

  if (!db) {
    return NextResponse.json(
      { error: "Order service is not configured." },
      { status: 503 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const input = parseCheckoutInput(body);

  if (!input) {
    return NextResponse.json(
      {
        error: "Check your contact, delivery details, and selected items.",
      },
      { status: 400 },
    );
  }

  const requestBody = body as Record<string, unknown>;

  // Verify the signed shipping quote before creating an order.
  const quote = verifyShippingQuote(
    requestBody.quoteToken,
    input.address.pincode,
    input.items,
    accessSecret,
  );

  if (!quote) {
    console.warn("[Checkout] Shipping quote verification failed.");

    return NextResponse.json(
      {
        error:
          "Your shipping quote is missing or expired. Refresh the shipping estimate and try again.",
      },
      {
        status: 409,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  const suppliedKey = request.headers.get("idempotency-key");

  if (suppliedKey && !isValidIdempotencyKey(suppliedKey)) {
    return NextResponse.json(
      { error: "Invalid idempotency key." },
      { status: 400 },
    );
  }

  const requestKey = suppliedKey || randomUUID();

  const addressIdentity = clientAddressForRateLimit(
    request.headers.get("x-real-ip"),
    request.headers.get("x-forwarded-for"),
  );

  const identityHash = createHmac("sha256", accessSecret)
    .update(addressIdentity)
    .digest("hex");

  const { data: allowed, error: rateError } = await db.rpc(
    "consume_checkout_rate_limit",
    {
      p_identity_hash: identityHash,
    },
  );

  if (rateError) {
    console.error("[Checkout] Rate limit check failed:", {
      message: rateError.message,
      code: rateError.code,
    });

    return NextResponse.json(
      { error: "Checkout is temporarily unavailable." },
      { status: 503 },
    );
  }

  if (!allowed) {
    return NextResponse.json(
      {
        error: "Too many checkout attempts. Please wait a few minutes.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": "600",
          "Cache-Control": "no-store",
        },
      },
    );
  }

  // Validate an optional signed-in session.
  const {
    user: checkoutUser,
    error: checkoutAuthError,
  } = await getCheckoutUser(request);

  if (checkoutAuthError) {
    return NextResponse.json(
      { error: checkoutAuthError },
      { status: 401 },
    );
  }

  // Never accept customer identity fields from the browser.
  const rpcCustomer: Record<string, unknown> = {
    ...input.customer,
  };

  if (checkoutUser) {
    const { data: linkedCustomer, error: lookupError } = await db
      .from("customers")
      .select("id")
      .eq("auth_user_id", checkoutUser.id)
      .maybeSingle();

    if (lookupError) {
      console.error("[Checkout] Customer lookup failed:", lookupError.message);

      return NextResponse.json(
        { error: "Unable to load your customer account." },
        { status: 500 },
      );
    }

    let customerId = linkedCustomer?.id;

    if (!customerId) {
      const { data: createdCustomer, error: createError } = await db
        .from("customers")
        .insert({
          auth_user_id: checkoutUser.id,
          full_name: input.customer.fullName,
          phone: input.customer.phone,
          email: input.customer.email || checkoutUser.email || null,
        })
        .select("id")
        .single();

      if (createError || !createdCustomer) {
        // A concurrent request may have created the linked record.
        const { data: retryCustomer, error: retryError } = await db
          .from("customers")
          .select("id")
          .eq("auth_user_id", checkoutUser.id)
          .maybeSingle();

        if (retryError || !retryCustomer) {
          console.error(
            "[Checkout] Customer creation failed:",
            createError?.message,
            retryError?.message,
          );

          return NextResponse.json(
            { error: "Unable to prepare your customer account." },
            { status: 500 },
          );
        }

        customerId = retryCustomer.id;
      } else {
        customerId = createdCustomer.id;
      }
    }

    // These fields are generated by the trusted server.
    rpcCustomer._authUserId = checkoutUser.id;
    rpcCustomer._customerId = customerId;
  }

  const fingerprint = checkoutFingerprint(input);

  const { data: checkoutData, error: checkoutError } = await db.rpc(
    "create_checkout_order",
    {
      p_request_key: requestKey,
      p_fingerprint: fingerprint,
      p_order_number: randomOrderNumber(),
      p_customer: rpcCustomer,
      p_address: input.address,
      p_items: input.items.map(({ slug, weight, quantity }) => ({
        slug,
        weight,
        quantity,
      })),
      p_shipping_charge: quote.charge,
    },
  );

  if (checkoutError || !checkoutData) {
    const message = checkoutError?.message || "";

    if (message.includes("INSUFFICIENT_STOCK")) {
      return NextResponse.json(
        {
          error:
            "One or more items no longer have enough stock. Please update your cart.",
        },
        { status: 409 },
      );
    }

    if (message.includes("Idempotency key reused")) {
      return NextResponse.json(
        {
          error:
            "This checkout key was already used for different details. Refresh your cart and try again.",
        },
        { status: 409 },
      );
    }

    if (
      message.includes("unavailable") ||
      message.includes("Invalid checkout") ||
      message.includes("Invalid shipping charge")
    ) {
      return NextResponse.json(
        { error: "One or more selected items are unavailable." },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Could not create the order." },
      { status: 503 },
    );
  }

  const checkout = checkoutData as CheckoutResult;

  if (
    !checkout.id ||
    !checkout.order_number ||
    !Number.isSafeInteger(Number(checkout.subtotal)) ||
    !Number.isSafeInteger(Number(checkout.shipping)) ||
    !Number.isSafeInteger(Number(checkout.total))
  ) {
    return NextResponse.json(
      { error: "The order service returned an invalid total." },
      { status: 503 },
    );
  }

  // Do not allow a retry to change the shipping charge
  // associated with an existing order.
  if (
    Number(checkout.shipping) !== quote.charge ||
    Number(checkout.total) !==
      Number(checkout.subtotal) + Number(checkout.shipping)
  ) {
    return NextResponse.json(
      {
        error:
          "This checkout already has a different shipping quote. Start a new checkout to refresh the amount.",
      },
      {
        status: 409,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  if (checkout.payment_status === "PAID") {
    return NextResponse.json(
      {
        error: "This checkout is already paid. Open your order confirmation.",
      },
      {
        status: 409,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  if (checkout.status === "CANCELLED") {
    return NextResponse.json(
      {
        error: "This checkout has expired. Start a new checkout.",
      },
      {
        status: 409,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  // Save the signed Shiprocket estimate.
  // Only fill a missing date; never overwrite an existing order date.
  if (quote.estimatedDays !== null) {
    const estimatedDeliveryDate = calculateEstimatedDeliveryDate(
      quote.estimatedDays,
    );

    const { error: deliveryDateError } = await db
      .from("orders")
      .update({
        estimated_delivery_date: estimatedDeliveryDate,
      })
      .eq("id", checkout.id)
      .is("estimated_delivery_date", null);

    if (deliveryDateError) {
      // Do not block payment because of this optional metadata update.
      console.error("[Checkout] Estimated delivery date save failed:", {
        orderId: checkout.id,
        message: deliveryDateError.message,
        code: deliveryDateError.code,
      });
    }
  }

  let razorpayOrderId =
    typeof checkout.razorpay_order_id === "string"
      ? checkout.razorpay_order_id
      : "";

  if (checkout.existing && !razorpayOrderId) {
    return NextResponse.json(
      {
        error: "Checkout is being prepared. Please retry shortly.",
      },
      {
        status: 409,
        headers: {
          "Retry-After": "2",
          "Cache-Control": "no-store",
        },
      },
    );
  }

  if (!checkout.existing) {
    try {
      const razorOrder = await createRazorpayOrder({
        amount: Number(checkout.total) * 100,
        receipt: checkout.order_number,
        keyId,
        keySecret,
      });

      const { data: linked, error: linkError } = await db.rpc(
        "link_checkout_payment_order",
        {
          p_order_id: checkout.id,
          p_razorpay_order_id: razorOrder.id,
        },
      );

      if (linkError || !linked) {
        console.error("[Checkout] Payment order linking failed:", {
          message: linkError?.message,
          code: linkError?.code,
        });

        throw new Error("Could not link payment order.");
      }

      razorpayOrderId = linked;
    } catch (error) {
      console.error("[Checkout] Payment setup failed:", {
        message:
          error instanceof Error
            ? error.message
            : "Unknown payment setup error",
      });

      await db.rpc("release_checkout_stock", {
        p_order_id: checkout.id,
      });

      return NextResponse.json(
        {
          error:
            "Payment setup failed. Please try again or contact the business.",
        },
        { status: 502 },
      );
    }
  }

  const accessToken = signOrderAccess(checkout.id, accessSecret);

  return NextResponse.json(
    {
      orderId: checkout.id,
      orderNumber: checkout.order_number,
      subtotal: Number(checkout.subtotal),
      shippingCharge: Number(checkout.shipping),
      total: Number(checkout.total),
      amount: Number(checkout.total) * 100,
      currency: "INR",
      razorpayOrderId,
      keyId,
      accessToken,
    },
    {
      status: checkout.existing ? 200 : 201,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
