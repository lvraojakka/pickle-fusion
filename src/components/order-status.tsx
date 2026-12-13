"use client";

import Script from "next/script";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { trackGAEvent } from "@/components/google-analytics";
type OrderItem = {
  id: string;
  product_name: string;
  weight?: string | null;
  quantity: number;
  unit_price: number;
  line_total?: number;
};

type OrderData = {
  order_number?: string;
  status?: string;
  payment_status?: string;
  shipping_status?: string;
  subtotal?: number;
  shipping?: number;
  total?: number;
  total_amount?: number;
  total_paid?: number;
  customer_name?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  estimated_delivery_date?: string | null;
};

type OrderSuccessProps = {
  orderNumber: string;
  initialOrderId?: string;
  initialToken?: string;
  customerEmail?: string;
  estimatedDeliveryDate?: string;
  order?: OrderData;
  items?: OrderItem[];
};

type GoogleSurveyOptInConfig = {
  merchant_id: number;
  order_id: string;
  email: string;
  delivery_country: string;
  estimated_delivery_date: string;
};

declare global {
  interface Window {
    gapi?: {
      load: (name: string, callback: () => void) => void;
      surveyoptin?: {
        render: (config: GoogleSurveyOptInConfig) => void;
      };
    };
  }
}

const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

function isValidDeliveryDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Google Customer Reviews opt-in.
 * This component is mounted only after the order API confirms
 * successful payment and provides a valid email and delivery date.
 */
function GoogleCustomerReviewsOptIn({
  orderNumber,
  email,
  estimatedDeliveryDate,
}: {
  orderNumber: string;
  email: string;
  estimatedDeliveryDate: string;
}) {
  const rendered = useRef(false);

  const merchantId = Number(process.env.NEXT_PUBLIC_GOOGLE_MERCHANT_ID);

  if (
    !Number.isSafeInteger(merchantId) ||
    merchantId <= 0 ||
    !orderNumber.trim() ||
    !email.trim() ||
    !isValidDeliveryDate(estimatedDeliveryDate)
  ) {
    return null;
  }

  const handleScriptLoad = () => {
    if (rendered.current || !window.gapi) {
      return;
    }

    window.gapi.load("surveyoptin", () => {
      const surveyOptIn = window.gapi?.surveyoptin;

      if (!surveyOptIn || rendered.current) {
        return;
      }

      try {
        surveyOptIn.render({
          merchant_id: merchantId,
          order_id: orderNumber,
          email,
          delivery_country: "IN",
          estimated_delivery_date: estimatedDeliveryDate,
        });

        rendered.current = true;
      } catch (error) {
        console.error("[Google Customer Reviews] Opt-in render failed:", error);
      }
    });
  };

  return (
    <Script
      src="https://apis.google.com/js/platform.js"
      strategy="afterInteractive"
      onLoad={handleScriptLoad}
      onError={() => {
        console.error(
          "[Google Customer Reviews] Could not load Google script.",
        );
      }}
    />
  );
}

export function OrderStatus({
  orderNumber,
  initialOrderId,
  initialToken,
  estimatedDeliveryDate,
  order,
  items = [],
}: OrderSuccessProps) {
  const [loadedOrder, setLoadedOrder] = useState<OrderData>();
  const [loadedCustomerEmail, setLoadedCustomerEmail] = useState("");
  const [loadedItems, setLoadedItems] = useState<OrderItem[]>([]);
  const [loadedAddress, setLoadedAddress] = useState<Record<
    string,
    unknown
  > | null>(null);

  const [orderLoading, setOrderLoading] = useState(true);
  const [, setOrderError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadOrderDetails() {
      setOrderLoading(true);
      setOrderError("");

      if (!initialOrderId || !initialToken) {
        if (active) {
          setOrderError("Missing order ID or access token in the URL.");
          setOrderLoading(false);
        }
        return;
      }

      try {
        const response = await fetch(
          `/api/checkout/${encodeURIComponent(initialOrderId)}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              accessToken: initialToken,
            }),
            cache: "no-store",
          },
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result?.error || result?.message || "Failed to load order details.",
          );
        }

        const orderData = result?.order ?? result;

        if (!orderData?.order_number) {
          throw new Error(
            "Valid order details were missing from the API response.",
          );
        }

        if (active) {
          setLoadedOrder(orderData);

          setLoadedItems(Array.isArray(result?.items) ? result.items : []);

          setLoadedAddress(result?.address ?? null);

          setLoadedCustomerEmail(
            typeof result?.customerEmail === "string"
              ? result.customerEmail.trim().toLowerCase()
              : "",
          );

          setOrderError("");
        }
      } catch (error) {
        console.error("[OrderStatus] Fetch failed:", error);

        if (active) {
          setOrderError(
            error instanceof Error
              ? error.message
              : "Failed to load order details.",
          );
        }
      } finally {
        if (active) {
          setOrderLoading(false);
        }
      }
    }

    void loadOrderDetails();

    return () => {
      active = false;
    };
  }, [initialOrderId, initialToken]);

  const params = useParams();
  const router = useRouter();

  const routeOrderId = Array.isArray(params.orderId)
    ? params.orderId[0]
    : params.orderId;

  const displayOrder = loadedOrder ?? order;

  const displayOrderNumber = displayOrder?.order_number || orderNumber;

  const displayItems = loadedItems.length > 0 ? loadedItems : items;

  const displayEstimatedDeliveryDate =
    displayOrder?.estimated_delivery_date || estimatedDeliveryDate || "";

  const subtotal = useMemo(
    () =>
      Number(
        displayOrder?.subtotal ??
          displayItems.reduce(
            (sum, item) =>
              sum +
              Number(
                item.line_total ?? Number(item.unit_price) * item.quantity,
              ),
            0,
          ),
      ),
    [displayOrder?.subtotal, displayItems],
  );

  const shipping = Number(displayOrder?.shipping ?? 0);

  const total = Number(
    displayOrder?.total ??
      displayOrder?.total_paid ??
      displayOrder?.total_amount ??
      subtotal + shipping,
  );

  useEffect(() => {
    // Only track orders confirmed as PAID by the API.
    if (
      !loadedOrder ||
      loadedOrder.payment_status?.toUpperCase() !== "PAID" ||
      !loadedOrder.order_number ||
      loadedItems.length === 0
    ) {
      return;
    }

    const transactionId = loadedOrder.order_number;
    const storageKey = `pf-ga4-purchase-${transactionId}`;

    // Prevent duplicate purchase events on refresh or remount.
    if (localStorage.getItem(storageKey)) {
      return;
    }

    const purchaseItems = loadedItems.map((item) => ({
      item_id: item.id,
      item_name: item.product_name,
      item_variant: item.weight || undefined,
      price: Number(item.unit_price),
      quantity: Number(item.quantity),
    }));

    const purchaseValue = Number(
      loadedOrder.total ??
        loadedOrder.total_paid ??
        loadedOrder.total_amount ??
        subtotal + shipping,
    );

    if (
      !Number.isFinite(purchaseValue) ||
      purchaseValue <= 0 ||
      !purchaseItems.length
    ) {
      return;
    }

    // Mark before sending to avoid duplicate events.
    localStorage.setItem(storageKey, "sent");

    trackGAEvent("purchase", {
      transaction_id: transactionId,
      currency: "INR",
      value: purchaseValue,
      shipping,
      items: purchaseItems,
    });

    console.log("[GA4] PURCHASE EVENT:", {
      transaction_id: transactionId,
      value: purchaseValue,
      items: purchaseItems,
    });
  }, [loadedOrder, loadedItems, subtotal, shipping]);

  const confirmed =
    (displayOrder?.status || "confirmed").toLowerCase() !== "cancelled";

  const displayAddress = loadedAddress;

  const address = displayAddress
    ? [
        displayAddress.line1,
        displayAddress.line2,
        displayAddress.area,
        displayAddress.city,
        displayAddress.state,
        displayAddress.pincode,
      ].filter(
        (line): line is string =>
          typeof line === "string" && line.trim().length > 0,
      )
    : [];

  // Only use API-loaded data to qualify for Google's survey opt-in.
  const googleOptInEligible =
    Boolean(loadedOrder) &&
    loadedOrder?.payment_status?.toUpperCase() === "PAID" &&
    Boolean(loadedOrder?.order_number) &&
    Boolean(loadedCustomerEmail) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loadedCustomerEmail) &&
    Boolean(loadedOrder?.estimated_delivery_date) &&
    isValidDeliveryDate(loadedOrder?.estimated_delivery_date || "");

  const copyOrderNumber = async () => {
    try {
      await navigator.clipboard.writeText(displayOrderNumber);
      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error("Failed to copy order number:", error);
    }
  };

  return (
    <main className="pf-success">
      {googleOptInEligible && loadedOrder?.order_number && (
        <GoogleCustomerReviewsOptIn
          orderNumber={loadedOrder.order_number}
          email={loadedCustomerEmail}
          estimatedDeliveryDate={loadedOrder.estimated_delivery_date!}
        />
      )}

      <section className="pf-content">
        <div className="pf-hero">
          <p className="pf-eyebrow">ORDER CONFIRMATION</p>

          <h1>
            {confirmed ? "Your order is confirmed!" : "Order status update"}
          </h1>

          <p className="pf-subtitle">
            Thank you for choosing Pickle Fusion. We’ve received your order and
            will prepare it soon.
          </p>

          <button
            type="button"
            className={`pf-order-number ${copied ? "is-copied" : ""}`}
            onClick={copyOrderNumber}
            title={copied ? "Copied!" : "Copy order number"}
          >
            <span>Order #{displayOrderNumber}</span>
            <span className="pf-copy-icon" aria-hidden="true">
              {copied ? "✓" : "▢"}
            </span>
          </button>
        </div>

        <section className="pf-progress" aria-label="Order progress">
          <div className="pf-progress-line" />

          <div className="pf-step pf-step-active">
            <span className="pf-step-icon">✓</span>
            <strong>Order confirmed</strong>
            <span>We’ve received your order</span>
          </div>

          <div className="pf-step">
            <span className="pf-step-icon">▤</span>
            <strong>Preparing</strong>
            <span>We’re packing it with care</span>
          </div>

          <div className="pf-step">
            <span className="pf-step-icon">↗</span>
            <strong>On its way</strong>
            <span>Your order is on the way</span>
          </div>
        </section>

        <div className="pf-cards">
          <section className="pf-card pf-order-card">
            <div className="pf-card-heading">
              <h2>Order details</h2>

              <span className="pf-status">
                <span className="pf-status-dot" />
                {confirmed
                  ? (displayOrder?.status || "CONFIRMED").toUpperCase()
                  : "CANCELLED"}
              </span>
            </div>

            <div className="pf-items">
              {displayItems.length > 0 ? (
                displayItems.map((item) => (
                  <div className="pf-item" key={item.id}>
                    <div className="pf-product-placeholder" aria-hidden="true">
                      <span>PF</span>
                    </div>

                    <div className="pf-product-info">
                      <strong>{item.product_name}</strong>
                      <span>{item.weight || ""}</span>
                    </div>

                    <span className="pf-quantity">Qty: {item.quantity}</span>

                    <strong className="pf-item-price">
                      {money(
                        Number(
                          item.line_total ??
                            Number(item.unit_price) * item.quantity,
                        ),
                      )}
                    </strong>
                  </div>
                ))
              ) : (
                <p className="pf-empty">
                  {orderLoading
                    ? "Loading your order items..."
                    : "No order items were found."}
                </p>
              )}
            </div>

            <div className="pf-totals">
              <div>
                <span>Subtotal</span>
                <span>{money(subtotal)}</span>
              </div>

              <div>
                <span>Shipping</span>
                <span className={shipping === 0 ? "pf-free" : ""}>
                  {shipping === 0 ? "FREE" : money(shipping)}
                </span>
              </div>

              <div className="pf-total">
                <strong>Total Paid</strong>
                <strong>{money(total)}</strong>
              </div>
            </div>

            <div className="pf-payment-row">
              <span>Payment</span>
              <strong>
                {(displayOrder?.payment_status || "PAID").toUpperCase()}
              </strong>
            </div>
          </section>

          <section className="pf-card pf-delivery-card">
            <h2>Delivery updates</h2>

            <div className="pf-address">
              <span className="pf-address-icon" aria-hidden="true">
                ⌖
              </span>

              <div>
                <strong>Shipping address</strong>

                {displayOrder?.customer_name && (
                  <span>{displayOrder.customer_name}</span>
                )}

                {address.length ? (
                  address.map((line, index) => (
                    <span key={`${line}-${index}`}>{line}</span>
                  ))
                ) : (
                  <span>Delivery address will appear here.</span>
                )}
              </div>
            </div>

            <button
              className="pf-track-button"
              onClick={() => router.push(`/track-order/${routeOrderId}`)}
              disabled={!routeOrderId}
            >
              <span aria-hidden="true">↗</span>
              Track your order
              <span aria-hidden="true">›</span>
            </button>

            <p className="pf-tracking-note">
              {displayOrder?.shipping_status
                ? `Shipping status: ${displayOrder.shipping_status}`
                : "Tracking details will be available once your order is shipped."}
            </p>

            {displayEstimatedDeliveryDate && (
              <p className="pf-tracking-note">
                Estimated delivery: {displayEstimatedDeliveryDate}
              </p>
            )}

            <div className="pf-trust">
              <div>
                <span className="pf-trust-icon">♧</span>
                <div>
                  <strong>Authentic Recipes</strong>
                  <span>Handcrafted with love</span>
                </div>
              </div>

              <div>
                <span className="pf-trust-icon">✓</span>
                <div>
                  <strong>Quality Assured</strong>
                  <span>Traditional taste, always</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="pf-actions">
          <button
            className="pf-primary-button"
            onClick={() => router.push("/shop")}
          >
            <span aria-hidden="true">＋</span>
            Continue shopping
            <span aria-hidden="true">›</span>
          </button>

          <button
            className="pf-secondary-button"
            onClick={() => router.push("/account/orders")}
          >
            View all orders
            <span aria-hidden="true">›</span>
          </button>
        </div>
      </section>
    </main>
  );
}
