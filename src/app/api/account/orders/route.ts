
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { adminDb } from "@/lib/supabase/supabase-admin";

export const dynamic = "force-dynamic";

function normalizePhone(value: string | null | undefined): string {
  return (value ?? "").replace(/\D/g, "").replace(/^0+/, "");
}

export async function GET(request: NextRequest) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!token) {
    return NextResponse.json(
      { error: "Please sign in to view your orders." },
      { status: 401 }
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return NextResponse.json(
      { error: "Authentication is not configured." },
      { status: 500 }
    );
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
    error: authError,
  } = await authClient.auth.getUser(token);

  if (authError || !user) {
    return NextResponse.json(
      { error: "Your session is invalid. Please sign in again." },
      { status: 401 }
    );
  }

  const db = adminDb();

  if (!db) {
    return NextResponse.json(
      { error: "Database configuration is missing." },
      { status: 500 }
    );
  }

  try {
    // Find the customer linked to the signed-in account.
    const { data: customer, error: customerError } = await db
      .from("customers")
      .select("id, phone")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (customerError) throw customerError;

    // Collect the customer's existing account-linked orders.
    let customerIds = customer ? [customer.id] : [];

    // Only use phone matching when Supabase confirms the phone is verified.
    const verifiedAuthPhone =
      user.phone && user.phone_confirmed_at
        ? normalizePhone(user.phone)
        : "";

const customerPhone = normalizePhone(customer?.phone);
    if (
  customer &&
  verifiedAuthPhone &&
  customerPhone &&
  verifiedAuthPhone === customerPhone
) {
      const { data: matchingCustomers, error: phoneError } = await db
        .from("customers")
        .select("id")
        .eq("phone", customer.phone);

      if (phoneError) throw phoneError;

      customerIds = [
        ...new Set([
          ...customerIds,
          ...(matchingCustomers ?? []).map((item) => item.id),
        ]),
      ];
    }

    if (customerIds.length === 0) {
      return NextResponse.json({ orders: [] });
    }

    const { data: orders, error: ordersError } = await db
      .from("orders")
      .select(
        "id, order_number, status, payment_status, shipping_status, subtotal, discount, shipping, total, created_at"
      )
      .in("customer_id", customerIds)
      .order("created_at", { ascending: false })
      .limit(100);

    if (ordersError) throw ordersError;

    const orderIds = (orders ?? []).map((order) => order.id);

    let items: {
      id: string;
      order_id: string;
      product_name: string;
      weight: string | null;
      quantity: number;
      unit_price: number;
      line_total: number;
    }[] = [];

    if (orderIds.length > 0) {
      const { data: orderItems, error: itemsError } = await db
        .from("order_items")
        .select(
          "id, order_id, product_name, weight, quantity, unit_price, line_total"
        )
        .in("order_id", orderIds);

      if (itemsError) throw itemsError;
      items = orderItems ?? [];
    }

    const itemsByOrder = new Map<string, typeof items>();

    for (const item of items) {
      const existing = itemsByOrder.get(item.order_id) ?? [];
      existing.push(item);
      itemsByOrder.set(item.order_id, existing);
    }

    return NextResponse.json({
      orders: (orders ?? []).map((order) => ({
        ...order,
        items: itemsByOrder.get(order.id) ?? [],
      })),
    });
  } catch (error) {
    console.error(
      "Customer orders lookup failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      { error: "Unable to load your orders right now." },
      { status: 500 }
    );
  }
}
