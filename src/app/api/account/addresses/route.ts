
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { adminDb } from "@/lib/supabase/supabase-admin";

export const dynamic = "force-dynamic";

const ADDRESS_FIELDS =
  "id, line1, line2, area, city, state, pincode, is_default, created_at";

type AddressData = {
  line1: string;
  line2: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
};

type AddressRecord = AddressData & {
  id: string;
  is_default: boolean;
  created_at: string;
};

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

function normalizeAddressText(value: string | null | undefined): string {
  return (value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
}

function isSameAddress(
  existing: AddressData,
  incoming: AddressData
): boolean {
  return (
    normalizeAddressText(existing.line1) === normalizeAddressText(incoming.line1) &&
    normalizeAddressText(existing.line2) === normalizeAddressText(incoming.line2) &&
    normalizeAddressText(existing.area) === normalizeAddressText(incoming.area) &&
    normalizeAddressText(existing.city) === normalizeAddressText(incoming.city) &&
    normalizeAddressText(existing.state) === normalizeAddressText(incoming.state) &&
    normalizeAddressText(existing.pincode) === normalizeAddressText(incoming.pincode)
  );
}

function validateAddress(body: Record<string, unknown>) {
  const address: AddressData = {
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
      error:
        "Enter your address, area, city, state, and valid 6-digit PIN code.",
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

async function setCustomerDefault(
  db: NonNullable<ReturnType<typeof adminDb>>,
  customerId: string,
  addressId: string
) {
  const { error: clearError } = await db
    .from("addresses")
    .update({ is_default: false })
    .eq("customer_id", customerId);

  if (clearError) throw clearError;

  const { data, error } = await db
    .from("addresses")
    .update({ is_default: true })
    .eq("id", addressId)
    .eq("customer_id", customerId)
    .select("id")
    .single();

  if (error) throw error;

  return data;
}

// GET: Load saved addresses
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
      .select(ADDRESS_FIELDS)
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

// POST: Save address without creating duplicates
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
        {
          error:
            "Your customer profile is not initialized. Refresh your account and try again.",
        },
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

    const customerId = context.customer.id;

    // Check existing addresses before inserting
    const { data: existingAddresses, error: lookupError } =
      await context.db
        .from("addresses")
        .select(ADDRESS_FIELDS)
        .eq("customer_id", customerId);

    if (lookupError) throw lookupError;

    const duplicate = (existingAddresses ?? []).find((item) =>
      isSameAddress(item, address)
    ) as AddressRecord | undefined;

    // Return the existing address if it is already saved
    if (duplicate) {
      let savedAddress = duplicate;

      if (body.is_default === true && !duplicate.is_default) {
        await setCustomerDefault(
          context.db,
          customerId,
          duplicate.id
        );

        const { data, error } = await context.db
          .from("addresses")
          .select(ADDRESS_FIELDS)
          .eq("id", duplicate.id)
          .eq("customer_id", customerId)
          .single();

        if (error) throw error;

        savedAddress = data as AddressRecord;
      }

      return NextResponse.json({
        address: savedAddress,
        duplicate: true,
        message: "This address is already saved.",
      });
    }

    const count = existingAddresses?.length ?? 0;

    if (count >= 20) {
      return NextResponse.json(
        { error: "You can save up to 20 addresses." },
        { status: 400 }
      );
    }

    const makeDefault = body.is_default === true || count === 0;

    if (makeDefault) {
      const { error: clearError } = await context.db
        .from("addresses")
        .update({ is_default: false })
        .eq("customer_id", customerId);

      if (clearError) throw clearError;
    }

    const { data, error } = await context.db
      .from("addresses")
      .insert({
        ...address,
        customer_id: customerId,
        is_default: makeDefault,
      })
      .select(ADDRESS_FIELDS)
      .single();

    if (error) {
      // Database unique index protection for simultaneous requests
      if (error.code === "23505") {
        const { data: latestAddresses, error: latestError } =
          await context.db
            .from("addresses")
            .select(ADDRESS_FIELDS)
            .eq("customer_id", customerId);

        if (latestError) throw latestError;

        const latestDuplicate = (latestAddresses ?? []).find((item) =>
          isSameAddress(item, address)
        ) as AddressRecord | undefined;

        if (latestDuplicate) {
          if (body.is_default === true && !latestDuplicate.is_default) {
            await setCustomerDefault(
              context.db,
              customerId,
              latestDuplicate.id
            );

            const { data: updated, error: updateError } =
              await context.db
                .from("addresses")
                .select(ADDRESS_FIELDS)
                .eq("id", latestDuplicate.id)
                .eq("customer_id", customerId)
                .single();

            if (updateError) throw updateError;

            return NextResponse.json({
              address: updated,
              duplicate: true,
            });
          }

          return NextResponse.json({
            address: latestDuplicate,
            duplicate: true,
            message: "This address is already saved.",
          });
        }
      }

      throw error;
    }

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

// PATCH: Update address or set default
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
    const customerId = context.customer.id;

    if (!id) {
      return NextResponse.json(
        { error: "Address ID is required." },
        { status: 400 }
      );
    }

    const { data: existing, error: lookupError } = await context.db
      .from("addresses")
      .select(ADDRESS_FIELDS)
      .eq("id", id)
      .eq("customer_id", customerId)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (!existing) {
      return NextResponse.json(
        { error: "Address not found." },
        { status: 404 }
      );
    }

    if (body.action === "set_default") {
      await setCustomerDefault(context.db, customerId, id);

      return NextResponse.json({
        success: true,
        addressId: id,
      });
    }

    const { address, error: validationError } = validateAddress(body);

    if (validationError || !address) {
      return NextResponse.json(
        { error: validationError },
        { status: 400 }
      );
    }

    // Prevent editing an address into an existing duplicate
    const { data: allAddresses, error: allError } = await context.db
      .from("addresses")
      .select(ADDRESS_FIELDS)
      .eq("customer_id", customerId)
      .neq("id", id);

    if (allError) throw allError;

    const duplicate = (allAddresses ?? []).some((item) =>
      isSameAddress(item, address)
    );

    if (duplicate) {
      return NextResponse.json(
        { error: "This address is already saved. Please use the existing address." },
        { status: 409 }
      );
    }

    const makeDefault = body.is_default === true;

    if (makeDefault) {
      const { error: clearError } = await context.db
        .from("addresses")
        .update({ is_default: false })
        .eq("customer_id", customerId);

      if (clearError) throw clearError;
    }

    const { data, error } = await context.db
      .from("addresses")
      .update({
        ...address,
        ...(makeDefault ? { is_default: true } : {}),
      })
      .eq("id", id)
      .eq("customer_id", customerId)
      .select(ADDRESS_FIELDS)
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "This address is already saved." },
          { status: 409 }
        );
      }

      throw error;
    }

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

// DELETE: Delete address while preserving order history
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

    const customerId = context.customer.id;

    const { data: existing, error: lookupError } = await context.db
      .from("addresses")
      .select("id, is_default")
      .eq("id", id)
      .eq("customer_id", customerId)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (!existing) {
      return NextResponse.json(
        { error: "Address not found." },
        { status: 404 }
      );
    }

    // Protect addresses used by existing orders
    const { count: orderCount, error: orderError } = await context.db
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("address_id", id);

    if (orderError) throw orderError;

    if ((orderCount ?? 0) > 0) {
      return NextResponse.json(
        {
          error:
            "This address is linked to an existing order and cannot be deleted.",
        },
        { status: 409 }
      );
    }

    const { error: deleteError } = await context.db
      .from("addresses")
      .delete()
      .eq("id", id)
      .eq("customer_id", customerId);

    if (deleteError) {
      if (deleteError.code === "23503") {
        return NextResponse.json(
          {
            error:
              "This address is linked to an existing order and cannot be deleted.",
          },
          { status: 409 }
        );
      }

      throw deleteError;
    }

    // Select another default address if the deleted one was default
    if (existing.is_default) {
      const { data: nextAddress, error: nextError } = await context.db
        .from("addresses")
        .select("id")
        .eq("customer_id", customerId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (nextError) throw nextError;

      if (nextAddress) {
        const { error: defaultError } = await context.db
          .from("addresses")
          .update({ is_default: true })
          .eq("id", nextAddress.id)
          .eq("customer_id", customerId);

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
