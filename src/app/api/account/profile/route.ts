
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { adminDb } from "@/lib/supabase/supabase-admin";

export const dynamic = "force-dynamic";

async function getAuthenticatedUser(request: NextRequest) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!token) {
    return { user: null, error: "Please sign in to continue." };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return { user: null, error: "Authentication is not configured." };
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
    return { user: null, error: "Your session is invalid or expired." };
  }

  return { user, error: null };
}

async function getOrCreateCustomer(
  db: NonNullable<ReturnType<typeof adminDb>>,
  user: NonNullable<
    Awaited<ReturnType<typeof getAuthenticatedUser>>["user"]
  >
) {
  const { data: existing, error: lookupError } = await db
    .from("customers")
    .select("id, full_name, email, phone")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (lookupError) throw lookupError;
  if (existing) return existing;

  const fullName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim().slice(0, 100)
      : "";

  const { data: created, error: insertError } = await db
    .from("customers")
    .insert({
      auth_user_id: user.id,
      full_name: fullName || "Customer",
      email: user.email ?? null,
      phone: null,
    })
    .select("id, full_name, email, phone")
    .single();

  if (!insertError && created) return created;

  // Another request may have created this user's record concurrently.
  const { data: concurrentCustomer, error: retryError } = await db
    .from("customers")
    .select("id, full_name, email, phone")
    .eq("auth_user_id", user.id)
    .maybeSingle();

  if (retryError) throw retryError;
  if (concurrentCustomer) return concurrentCustomer;

  throw insertError ?? new Error("Unable to create customer record.");
}

export async function POST(request: NextRequest) {
  const { user, error: authError } = await getAuthenticatedUser(request);

  if (!user) {
    return NextResponse.json(
      { error: authError },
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
    const customer = await getOrCreateCustomer(db, user);

    return NextResponse.json({
      profile: {
        userId: user.id,
        email: user.email ?? null,
        fullName: customer.full_name || "",
        phone: customer.phone ?? null,
        customerId: customer.id,
        customerLinked: true,
      },
    });
  } catch (error) {
   console.error("Customer account linking failed:", error);

    return NextResponse.json(
      { error: "Unable to initialize your customer profile." },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  const { user, error: authError } = await getAuthenticatedUser(request);

  if (!user) {
    return NextResponse.json(
      { error: authError },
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
    const { data: customer, error } = await db
      .from("customers")
      .select("id, full_name, email, phone")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json({
      profile: {
        userId: user.id,
        email: user.email ?? null,
        fullName:
          customer?.full_name ??
          user.user_metadata?.full_name ??
          "",
        phone: customer?.phone ?? null,
        customerId: customer?.id ?? null,
        customerLinked: Boolean(customer),
      },
    });
  } catch (error) {
    console.error(
      "Account profile lookup failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      { error: "Unable to load your customer profile." },
      { status: 500 }
    );
  }
}


export async function PATCH(request: NextRequest) {
  const { user, error: authError } = await getAuthenticatedUser(request);

  if (!user) {
    return NextResponse.json(
      { error: authError },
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
    const body = await request.json();

    const fullName =
      typeof body.fullName === "string" ? body.fullName.trim() : "";
    const phone =
      typeof body.phone === "string" ? body.phone.trim() : "";

    if (fullName.length < 2 || fullName.length > 100) {
      return NextResponse.json(
        { error: "Name must contain between 2 and 100 characters." },
        { status: 400 }
      );
    }

    if (phone && !/^[0-9+\s()-]{7,20}$/.test(phone)) {
      return NextResponse.json(
        { error: "Enter a valid phone number." },
        { status: 400 }
      );
    }

    const { data: customer, error: lookupError } = await db
      .from("customers")
      .select("id")
      .eq("auth_user_id", user.id)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (!customer) {
      return NextResponse.json(
        { error: "Customer profile not found. Refresh your account and try again." },
        { status: 404 }
      );
    }

    const { data: updated, error: updateError } = await db
      .from("customers")
      .update({
        full_name: fullName,
        phone: phone || null,
      })
      .eq("id", customer.id)
      .eq("auth_user_id", user.id)
      .select("id, full_name, email, phone")
      .single();

    if (updateError) throw updateError;

    // Keep the display name in Supabase Auth metadata in sync.
    const { error: metadataError } = await db.auth.admin.updateUserById(
      user.id,
      {
        user_metadata: {
          ...user.user_metadata,
          full_name: fullName,
        },
      }
    );

    if (metadataError) {
      console.error("Could not update auth display name:", metadataError.message);
    }

    return NextResponse.json({
      profile: {
        userId: user.id,
        customerId: updated.id,
        fullName: updated.full_name,
        email: user.email ?? null,
        phone: updated.phone ?? "",
        customerLinked: true,
      },
    });
  } catch (error) {
    console.error(
      "Customer profile update failed:",
      error instanceof Error ? error.message : "Unknown error"
    );

    return NextResponse.json(
      { error: "Unable to save your profile. Please try again." },
      { status: 500 }
    );
  }
}
