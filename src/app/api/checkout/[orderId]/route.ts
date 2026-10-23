
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { verifyOrderAccess } from "@/lib/payments/crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ orderId: string }> },
) {
  const { orderId } = await context.params;

  const secret =
    process.env.ORDER_ACCESS_SECRET ||
    process.env.RAZORPAY_KEY_SECRET;

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request body." },
      { status: 400 },
    );
  }

  const token =
    body &&
    typeof body === "object" &&
    typeof (body as Record<string, unknown>).accessToken === "string"
      ? (body as Record<string, string>).accessToken
      : "";

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!secret || !url || !serviceKey) {
    return NextResponse.json(
      { error: "Order tracking is not configured." },
      { status: 503 },
    );
  }

  // Preserve secure order access verification.
  if (
    !/^[0-9a-f-]{36}$/i.test(orderId) ||
    !verifyOrderAccess(token, orderId, secret)
  ) {
    return NextResponse.json(
      { error: "Order access denied." },
      { status: 403 },
    );
  }

  const db = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  // Fetch the full order record needed by the order-success page.
  const { data: order, error: orderError } = await db
    .from("orders")
    .select(
      "id,order_number,customer_id,address_id,status,payment_status,shipping_status,subtotal,discount,shipping_charge,total,created_at",
    )
    .eq("id", orderId)
    .maybeSingle();

  if (orderError) {
    console.error("[Checkout API] Order query failed:", orderError);

    return NextResponse.json(
      { error: "Could not load order details." },
      { status: 503 },
    );
  }

  if (!order) {
    return NextResponse.json(
      { error: "Order not found." },
      { status: 404 },
    );
  }

  // Fetch the products belonging to this order.
  const { data: items, error: itemsError } = await db
    .from("order_items")
    .select(
      "id,order_id,product_name,weight,quantity,unit_price,line_total",
    )
    .eq("order_id", orderId);

  if (itemsError) {
    console.error("[Checkout API] Items query failed:", itemsError);

    return NextResponse.json(
      { error: "Could not load order items." },
      { status: 503 },
    );
  }

  // Fetch the shipping address belonging to this customer.
  let address = null;

  if (order.address_id && order.customer_id) {
    const { data: addressData, error: addressError } = await db
      .from("addresses")
      .select("line1,line2,area,city,state,pincode")
      .eq("id", order.address_id)
      .eq("customer_id", order.customer_id)
      .maybeSingle();

    if (addressError) {
      console.error(
        "[Checkout API] Address query failed:",
        addressError,
      );

      return NextResponse.json(
        { error: "Could not load shipping address." },
        { status: 503 },
      );
    }

    address = addressData;
  }
  // Return one consistent response structure for OrderStatus.
  return NextResponse.json(
    {
      order: {
        ...order,
        shipping_charge: Number(order.shipping_charge ?? 0),
        subtotal: Number(order.subtotal ?? 0),
        discount: Number(order.discount ?? 0),
        total: Number(order.total ?? 0),
      },
      items: items ?? [],
      address,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
