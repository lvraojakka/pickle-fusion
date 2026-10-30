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
      { status: 401 },
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return NextResponse.json(
      { error: "Authentication is not configured." },
      { status: 500 },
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
      { status: 401 },
    );
  }

  const db = adminDb();

  if (!db) {
    return NextResponse.json(
      { error: "Database configuration is missing." },
      { status: 500 },
    );
  }

  try {
    // Find the signed-in customer.
    const { data: customer, error: customerError } = await db
      .from("customers")
      .select("id, full_name, phone, email")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (customerError) throw customerError;

    let customerIds = customer ? [customer.id] : [];

    // Only match additional customer records using a verified auth phone.
    const verifiedAuthPhone =
      user.phone && user.phone_confirmed_at ? normalizePhone(user.phone) : "";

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

    // Fetch customer details for all account-linked customer IDs.
    const { data: customers, error: customersError } = await db
      .from("customers")
      .select("id, full_name, phone, email")
      .in("id", customerIds);

    if (customersError) throw customersError;

    const customersById = new Map(
      (customers ?? []).map((item) => [item.id, item]),
    );

    // Fetch orders.
    const { data: orders, error: ordersError } = await db
      .from("orders")
      .select(
        `
    id,
    order_number,
    customer_id,
    address_id,
    status,
    payment_status,
    shipping_status,
    subtotal,
    discount,
    shipping,
    total,
    razorpay_order_id,
    razorpay_payment_id,
    shipment_id,
    awb,
    courier,
    created_at
  `,
      )
      .in("customer_id", customerIds)
      .order("created_at", { ascending: false })
      .limit(100);

    if (ordersError) throw ordersError;

    const orderIds = (orders ?? []).map((order) => order.id);

    // Fetch delivery addresses belonging to these customers.
    const addressIds = [
      ...new Set(
        (orders ?? [])
          .map((order) => order.address_id)
          .filter((id): id is string => Boolean(id)),
      ),
    ];

    const addressesById = new Map<
      string,
      {
        id: string;
        customer_id: string;
        line1: string | null;
        line2: string | null;
        area: string | null;
        city: string | null;
        state: string | null;
        pincode: string | null;
      }
    >();

    if (addressIds.length > 0) {
      const { data: addresses, error: addressesError } = await db
        .from("addresses")
        .select("id, customer_id, line1, line2, area, city, state, pincode")
        .in("id", addressIds)
        .in("customer_id", customerIds);

      if (addressesError) throw addressesError;

      for (const address of addresses ?? []) {
        addressesById.set(address.id, address);
      }
    }

    // Fetch order items.
    type OrderItemData = {
      id: string;
      order_id: string;
      variant_id: string | null;
      product_name: string;
      weight: string | null;
      quantity: number;
      unit_price: number;
      line_total: number;
      product_slug: string | null;
      image_url: string | null;
    };

    let items: OrderItemData[] = [];

    if (orderIds.length > 0) {
      const { data: orderItems, error: itemsError } = await db
        .from("order_items")
        .select(
          "id, order_id, variant_id, product_name, weight, quantity, unit_price, line_total",
        )
        .in("order_id", orderIds);

      if (itemsError) throw itemsError;

      const rawItems = orderItems ?? [];

      const variantIds = [
        ...new Set(
          rawItems
            .map((item) => item.variant_id)
            .filter((id): id is string => Boolean(id)),
        ),
      ];

      const variantsById = new Map<string, { product_id: string }>();

      if (variantIds.length > 0) {
        const { data: variants, error: variantsError } = await db
          .from("product_variants")
          .select("id, product_id")
          .in("id", variantIds);

        if (variantsError) throw variantsError;

        for (const variant of variants ?? []) {
          variantsById.set(variant.id, {
            product_id: variant.product_id,
          });
        }
      }

      const productIds = [
        ...new Set(
          [...variantsById.values()].map((variant) => variant.product_id),
        ),
      ];

      const productsById = new Map<
        string,
        { slug: string | null; image_url: string | null }
      >();

      if (productIds.length > 0) {
        const { data: products, error: productsError } = await db
          .from("products")
          .select("id, slug, image_url")
          .in("id", productIds);

        if (productsError) throw productsError;

        for (const product of products ?? []) {
          productsById.set(product.id, {
            slug: product.slug,
            image_url: product.image_url,
          });
        }
      }

      items = rawItems.map((item) => {
        const variant = item.variant_id
          ? variantsById.get(item.variant_id)
          : undefined;

        const product = variant
          ? productsById.get(variant.product_id)
          : undefined;

        return {
          ...item,
          product_slug: product?.slug ?? null,
          image_url: product?.image_url ?? null,
        };
      });
    }

    // Group order items.
    const itemsByOrder = new Map<string, OrderItemData[]>();

    for (const item of items) {
      const existing = itemsByOrder.get(item.order_id) ?? [];
      existing.push(item);
      itemsByOrder.set(item.order_id, existing);
    }

    return NextResponse.json({
      orders: (orders ?? []).map((order) => ({
        ...order,
        customer: customersById.get(order.customer_id) ?? null,
        address: order.address_id
          ? (addressesById.get(order.address_id) ?? null)
          : null,
        items: itemsByOrder.get(order.id) ?? [],
      })),
    });
  } catch (error) {
    console.error(
      "Customer orders lookup failed:",
      error instanceof Error ? error.message : "Unknown error",
    );

    return NextResponse.json(
      { error: "Unable to load your orders right now." },
      { status: 500 },
    );
  }
}
