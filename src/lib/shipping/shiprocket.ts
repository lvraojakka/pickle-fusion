import { createHash } from "node:crypto";

const DEFAULT_BASE_URL =
  "https://apiv2.shiprocket.in/v1/external";

const baseUrl = () =>
  (process.env.SHIPROCKET_API_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");

export type ShiprocketOrder = {
  order_id: string;
  order_date: string;
  channel_id?: string;
  comment?: string;
  pickup_location: string;
  billing_customer_name: string;
  billing_last_name?: string;
  billing_address: string;
  billing_address_2?: string;
  billing_city: string;
  billing_pincode: string;
  billing_state: string;
  billing_country: string;
  billing_email?: string;
  billing_phone: string;
  shipping_charges?: number;
  giftwrap_charges?: number;
  transaction_charges?: number;
  total_discount?: number;
  shipping_is_billing: boolean;
  order_items: {
    name: string;
    sku: string;
    units: number;
    selling_price: number;
  }[];
  payment_method: "Prepaid" | "COD";
  sub_total: number;
  length: number;
  breadth: number;
  height: number;
  weight: number;
};

export type ShiprocketOrderResponse = { order_id: number; shipment_id: number };
export type ShiprocketAwbResponse = {
  awb_assign_status?: number;
  response?: {
    data?: {
      awb_code?: string;
      courier_name?: string;
      courier_company_id?: number;
    };
  };
};

type CachedToken = { token: string; expiresAt: number; identity: string };
let tokenCache: CachedToken | undefined;

export class ShippingNotConfiguredError extends Error {
  constructor() {
    super("Shiprocket credentials are not configured.");
    this.name = "ShippingNotConfiguredError";
  }
}

function credentials() {
  const email = process.env.SHIPROCKET_EMAIL;
  const password = process.env.SHIPROCKET_PASSWORD;
  if (!email || !password) throw new ShippingNotConfiguredError();
  const identity = createHash("sha256")
    .update(`${email}\u0000${password}`)
    .digest("hex");
  return { email, password, identity };
}

async function token(forceRefresh = false): Promise<string> {
  const { email, password, identity } = credentials();
console.log('email ,', email);
console.log('password ,', password);
  if (
    !forceRefresh &&
    tokenCache?.identity === identity &&
    tokenCache.expiresAt > Date.now() + 60_000
  ) {
    return tokenCache.token;
  }

  const response = await fetch(`${baseUrl()}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });

  const responseText = await response.text();

  if (!response.ok) {
    // Do not log credentials or authentication tokens.
    const safeBody = responseText
      .replace(/"token"\s*:\s*"[^"]*"/gi, '"token":"[REDACTED]"')
      .slice(0, 500);

    throw new Error(
      `Shiprocket authentication failed (${response.status}): ${safeBody}`,
    );
  }

  let payload: { token?: unknown };

  try {
    payload = JSON.parse(responseText);
  } catch {
    throw new Error(
      "Shiprocket authentication returned an invalid JSON response.",
    );
  }

  if (typeof payload.token !== "string" || !payload.token) {
    throw new Error(
      "Shiprocket authentication returned no token.",
    );
  }

  tokenCache = {
    token: payload.token,
    expiresAt: Date.now() + 9 * 24 * 60 * 60 * 1000,
    identity,
  };

  return payload.token;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const send = async (accessToken: string) =>
    fetch(`${baseUrl()}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });
  let response = await send(await token());
  // Retry once after an expired or revoked token. Do not retry any other failure automatically.
  if (response.status === 401) response = await send(await token(true));
  const payload: unknown = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new Error(`Shiprocket request failed (${response.status}).`);
  return payload as T;
}

export const shiprocket = {
  isConfigured: () =>
    Boolean(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD),
  createOrder: (order: ShiprocketOrder) =>
    request<ShiprocketOrderResponse>("/orders/create/adhoc", {
      method: "POST",
      body: JSON.stringify(order),
    }),
  generateAwb: (shipmentId: number, courierId?: number) => {
    if (!Number.isSafeInteger(shipmentId) || shipmentId <= 0)
      throw new Error("A valid Shiprocket shipment ID is required.");
    return request<ShiprocketAwbResponse>("/courier/assign/awb", {
      method: "POST",
      body: JSON.stringify({
        shipment_id: shipmentId,
        ...(courierId ? { courier_id: courierId } : {}),
      }),
    });
  },
  track: (shipmentId: number) => {
    if (!Number.isSafeInteger(shipmentId) || shipmentId <= 0)
      throw new Error("A valid Shiprocket shipment ID is required.");
    return request<unknown>(`/courier/track/shipment/${shipmentId}`);
  },
  trackByAwb: (awb: string) => {
    if (!/^[-A-Za-z0-9]+$/.test(awb))
      throw new Error("A valid AWB code is required.");
    return request<unknown>(`/courier/track/awb/${encodeURIComponent(awb)}`);
  },
  cancel: (shiprocketOrderIds: number[]) => {
    if (
      !shiprocketOrderIds.length ||
      shiprocketOrderIds.some((id) => !Number.isSafeInteger(id) || id <= 0)
    ) {
      throw new Error(
        "Valid Shiprocket order IDs are required for cancellation.",
      );
    }
    return request<{ message?: string }>("/orders/cancel", {
      method: "POST",
      body: JSON.stringify({ ids: shiprocketOrderIds }),
    });
  },
};
