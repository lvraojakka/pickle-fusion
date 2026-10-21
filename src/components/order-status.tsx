
"use client";

import { useParams, useRouter } from "next/navigation";
import { useMemo } from "react";

type OrderItem = {
  id: string;
  product_name: string;
  weight?: string | null;
  quantity: number;
  unit_price: number;
  line_total?: number;
};


type OrderSuccessProps = {
  orderNumber: string;
  initialOrderId?: string;
  initialToken?: string;

  order?: {
    order_number?: string;
    status?: string;
    payment_status?: string;
    shipping_status?: string;
    subtotal?: number;
    shipping_charge?: number;
    total_amount?: number;
    total_paid?: number;
    customer_name?: string;
    address_line1?: string;
    address_line2?: string;
    city?: string;
    state?: string;
    postal_code?: string;
    country?: string;
  };

  items?: OrderItem[];
};



const money = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

export default function OrderSuccessPage({
  orderNumber,
  initialOrderId,
  initialToken,
  order,
  items = [],
}: OrderSuccessProps) {
  const params = useParams();
  const router = useRouter();

  const routeOrderId = Array.isArray(params.orderId)
    ? params.orderId[0]
    : params.orderId;

const displayOrderNumber = order?.order_number || orderNumber;
  const subtotal = useMemo(
    () =>
      order?.subtotal ??
      items.reduce(
        (sum, item) =>
          sum + (item.line_total ?? item.unit_price * item.quantity),
        0,
      ),
    [order?.subtotal, items],
  );

  const shipping = order?.shipping_charge ?? 0;
  const total = order?.total_paid ?? order?.total_amount ?? subtotal + shipping;

  const confirmed =
    (order?.status || "confirmed").toLowerCase() !== "cancelled";

  const address = [
    order?.address_line1,
    order?.address_line2,
    [order?.city, order?.postal_code].filter(Boolean).join(" - "),
    order?.state,
    order?.country,
  ].filter(Boolean);

  const copyOrderNumber = async () => {
    try {
      await navigator.clipboard.writeText(orderNumber);
    } catch {
      // Clipboard access may be unavailable in some browsers.
    }
  };

  return (
    <main className="pf-success">
      <section className="pf-content">
        <div className="pf-hero">
          <p className="pf-eyebrow">ORDER CONFIRMATION</p>

          <h1>
            {confirmed
              ? "Your order is confirmed!"
              : "Order status update"}
          </h1>

          <p className="pf-subtitle">
            Thank you for choosing Pickle Fusion. We’ve received your order
            and will prepare it soon.
          </p>

          <button
            type="button"
            className="pf-order-number"
            onClick={copyOrderNumber}
            title="Copy order number"
          >
            <span>Order #{displayOrderNumber}</span>
            <span className="pf-copy-icon" aria-hidden="true">
              ▢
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
                  ? (order?.status || "CONFIRMED").toUpperCase()
                  : "CANCELLED"}
              </span>
            </div>

            <div className="pf-items">
              {items.length ? (
                items.map((item) => (
                  <div className="pf-item" key={item.id}>
                    <div className="pf-product-placeholder" aria-hidden="true">
                      <span>PF</span>
                    </div>

                    <div className="pf-product-info">
                      <strong>{item.product_name}</strong>
                      <span>{item.weight || ""}</span>
                    </div>

                    <span className="pf-quantity">
                      Qty: {item.quantity}
                    </span>

                    <strong className="pf-item-price">
                      {money(
                        item.line_total ??
                          item.unit_price * item.quantity,
                      )}
                    </strong>
                  </div>
                ))
              ) : (
                <p className="pf-empty">
                  Your order has been received. Order items will appear here
                  when available.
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
                {(order?.payment_status || "PAID").toUpperCase()}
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
                {order?.customer_name && <span>{order.customer_name}</span>}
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
              {order?.shipping_status
                ? `Shipping status: ${order.shipping_status}`
                : "Tracking details will be available once your order is shipped."}
            </p>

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
