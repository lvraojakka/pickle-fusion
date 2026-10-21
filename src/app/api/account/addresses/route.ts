
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { adminDb } from "@/lib/supabase/supabase-admin";

export const dynamic = "force-dynamic";

async function getContext(request: NextRequest) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!token) {
    return { user: null, db: null, customer: null, error: "Please sign in." };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return {
      user: null,
      db: null,
      customer: null,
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
    error: authError,
  } = await authClient.auth.getUser(token);

  if (authError || !user) {
    return {
      user: null,
      db: null,
      customer: null,
      error: "Your session is invalid. Please sign in again.",
    };
  }

  const db = adminDb();

  if (!db) {
    return {
      user,
      db: null,
      customer: null,
      error: "Database configuration is missing.",
    };
  }

  const { data: customer, error: customerError } = await db
    .from("customers")
    .select("id")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (customerError) {
    throw customerError;
  }

  return { user, db, customer, error: null };
}

function cleanText(value: unknown, maxLength = 150): string {
  return typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";
}

function validateAddress(body: Record<string, unknown>) {
  const address = {
    line1: cleanText(body.line1, 200),
    line2: cleanText(body.line2, 200),
    area: cleanText(body.area, 150),
    city: cleanText(body.city, 100),
    state: cleanText(body.state, 100),
    pincode: cleanText(body.pincode, 10),
  };

  if (
    !address.line1 ||
    !address.area ||
    !address.city ||
    !address.state ||
    !/^\d{6}$/.test(address.pincode)
  ) {
    return {
      address: null,
      error: "Enter your address, area, city, state, and valid 6-digit PIN code.",
    };
  }

  return { address, error: null };
}

async function readBody(request: NextRequest) {
  const body: unknown = await request.json();

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Invalid request body.");
  }

  return body as Record<string, unknown>;
}

export async function GET(request: NextRequest) {
  try {
    const context = await getContext(request);

    if (!context.user || !context.db) {
      return NextResponse.json(
        { error: context.error },
        { status: context.user ? 500 : 401 }
      );
    }

    if (!context.customer) {
      return NextResponse.json({ addresses: [] });
    }

    const { data, error } = await context.db
      .from("addresses")
      .select("id, line1, line2, area, city, state, pincode, is_default, created_at")
      .eq("customer_id", context.customer.id)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) throw error;

    return NextResponse.json({ addresses: data ?? [] });
  } catch (error) {
    console.error(
      "Address list failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      { error: "Unable to load your addresses." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const context = await getContext(request);

    if (!context.user || !context.db) {
      return NextResponse.json(
        { error: context.error },
        { status: context.user ? 500 : 401 }
      );
    }

    if (!context.customer) {
      return NextResponse.json(
        { error: "Your customer profile is not initialized. Refresh your account and try again." },
        { status: 409 }
      );
    }

    const body = await readBody(request);
    const { address, error: validationError } = validateAddress(body);

    if (validationError || !address) {
      return NextResponse.json(
        { error: validationError },
        { status: 400 }
      );
    }

    const { count, error: countError } = await context.db
      .from("addresses")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", context.customer.id);

    if (countError) throw countError;

    if ((count ?? 0) >= 20) {
      return NextResponse.json(
        { error: "You can save up to 20 addresses." },
        { status: 400 }
      );
    }

    const makeDefault =
      body.is_default === true || (count ?? 0) === 0;

    if (makeDefault) {
      const { error: clearError } = await context.db
        .from("addresses")
        .update({ is_default: false })
        .eq("customer_id", context.customer.id);

      if (clearError) throw clearError;
    }

    const { data, error } = await context.db
      .from("addresses")
      .insert({
        ...address,
        customer_id: context.customer.id,
        is_default: makeDefault,
      })
      .select("id, line1, line2, area, city, state, pincode, is_default, created_at")
      .single();

    if (error) throw error;

    return NextResponse.json({ address: data }, { status: 201 });
  } catch (error) {
    console.error(
      "Address creation failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      { error: "Unable to save your address. Please try again." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const context = await getContext(request);

    if (!context.user || !context.db) {
      return NextResponse.json(
        { error: context.error },
        { status: context.user ? 500 : 401 }
      );
    }

    if (!context.customer) {
      return NextResponse.json(
        { error: "Customer profile not found." },
        { status: 409 }
      );
    }

    const body = await readBody(request);
    const id = cleanText(body.id, 100);

    if (!id) {
      return NextResponse.json(
        { error: "Address ID is required." },
        { status: 400 }
      );
    }

    const { data: existing, error: lookupError } = await context.db
      .from("addresses")
      .select("id, is_default")
      .eq("id", id)
      .eq("customer_id", context.customer.id)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (!existing) {
      return NextResponse.json(
        { error: "Address not found." },
        { status: 404 }
      );
    }

    if (body.action === "set_default") {
      const { error: clearError } = await context.db
        .from("addresses")
        .update({ is_default: false })
        .eq("customer_id", context.customer.id);

      if (clearError) throw clearError;

      const { data, error } = await context.db
        .from("addresses")
        .update({ is_default: true })
        .eq("id", id)
        .eq("customer_id", context.customer.id)
        .select("id")
        .single();

      if (error) throw error;

      return NextResponse.json({ success: true, addressId: data.id });
    }

    const { address, error: validationError } = validateAddress(body);

    if (validationError || !address) {
      return NextResponse.json(
        { error: validationError },
        { status: 400 }
      );
    }

    const makeDefault = body.is_default === true;

    if (makeDefault) {
      const { error: clearError } = await context.db
        .from("addresses")
        .update({ is_default: false })
        .eq("customer_id", context.customer.id);

      if (clearError) throw clearError;
    }

    const { data, error } = await context.db
      .from("addresses")
      .update({
        ...address,
        ...(makeDefault ? { is_default: true } : {}),
      })
      .eq("id", id)
      .eq("customer_id", context.customer.id)
      .select("id, line1, line2, area, city, state, pincode, is_default, created_at")
      .single();

    if (error) throw error;

    return NextResponse.json({ address: data });
  } catch (error) {
    console.error(
      "Address update failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      { error: "Unable to update your address." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const context = await getContext(request);

    if (!context.user || !context.db) {
      return NextResponse.json(
        { error: context.error },
        { status: context.user ? 500 : 401 }
      );
    }

    if (!context.customer) {
      return NextResponse.json(
        { error: "Customer profile not found." },
        { status: 409 }
      );
    }

    const id = cleanText(
      new URL(request.url).searchParams.get("id"),
      100
    );

    if (!id) {
      return NextResponse.json(
        { error: "Address ID is required." },
        { status: 400 }
      );
    }

    const { data: existing, error: lookupError } = await context.db
      .from("addresses")
      .select("id, is_default")
      .eq("id", id)
      .eq("customer_id", context.customer.id)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (!existing) {
      return NextResponse.json(
        { error: "Address not found." },
        { status: 404 }
      );
    }

    const { error: deleteError } = await context.db
      .from("addresses")
      .delete()
      .eq("id", id)
      .eq("customer_id", context.customer.id);

    if (deleteError) throw deleteError;

    if (existing.is_default) {
      const { data: nextAddress, error: nextError } = await context.db
        .from("addresses")
        .select("id")
        .eq("customer_id", context.customer.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (nextError) throw nextError;

      if (nextAddress) {
        const { error: defaultError } = await context.db
          .from("addresses")
          .update({ is_default: true })
          .eq("id", nextAddress.id)
          .eq("customer_id", context.customer.id);

        if (defaultError) throw defaultError;
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(
      "Address deletion failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      { error: "Unable to delete your address." },
      { status: 500 }
    );
  }
}
