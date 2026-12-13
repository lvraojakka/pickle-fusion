"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { supabaseAuth } from "@/lib/supabase/supabase-client";

type OrderAddress = {
  line1: string | null;
  line2: string | null;
  area: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
};

type OrderCustomer = {
  full_name: string | null;
  phone: string | null;
  email: string | null;
};

type OrderItem = {
  id: string;
  product_name: string;
  product_slug: string | null;
  image_url: string | null;
  weight: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
};

type Order = {
  id: string;
  order_number: string;
  customer_id: string;
  address_id: string | null;
  status: string;
  payment_status: string;
  shipping_status: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  shipment_id: string | null;
  awb: string | null;
  courier: string | null;
  created_at: string;
  customer: OrderCustomer | null;
  address: OrderAddress | null;
  items: OrderItem[];
};

function money(value: number | null | undefined) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value ?? 0);
}

function formatStatus(value: string | null | undefined) {
  if (!value) return "Not available";

  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function getProgress(order: Order) {
  const status = `${order.status} ${order.shipping_status}`.toLowerCase();

  const cancelled = status.includes("cancel");
  const delivered = status.includes("delivered");

  const shipped =
    delivered ||
    status.includes("shipped") ||
    status.includes("ready_to_ship") ||
    status.includes("ready to ship") ||
    status.includes("out_for_delivery");

  const confirmed =
    shipped ||
    ["confirmed", "processing", "packed", "completed"].some((value) =>
      order.status.toLowerCase().includes(value),
    ) ||
    order.payment_status.toLowerCase() === "paid";

  return [
    { label: "Order Placed", complete: true },
    { label: "Confirmed", complete: confirmed },
    { label: "Shipped", complete: shipped },
    { label: "Delivered", complete: delivered },
  ].map((step) => ({
    ...step,
    complete: cancelled ? false : step.complete,
  }));
}

function getShippingLabel(order: Order) {
  const shipping = order.shipping_status?.toLowerCase() ?? "";

  if (shipping.includes("cancel")) return "Cancelled";
  if (shipping.includes("delivered")) return "Delivered";
  if (shipping.includes("out_for_delivery")) return "Out for Delivery";
  if (shipping.includes("shipped")) return "Shipped";
  if (shipping.includes("ready")) return "Ready to Ship";

  return formatStatus(order.shipping_status);
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="8" y="8" width="13" height="13" rx="2" />
      <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m5 12 4 4L19 6" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m16 16 5 5" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </svg>
  );
}

export default function OrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [copiedOrder, setCopiedOrder] = useState("");
  const [expandedOrders, setExpandedOrders] = useState<string[]>([]);

  useEffect(() => {
    let active = true;

    async function loadOrders() {
      try {
        const {
          data: { session },
          error: sessionError,
        } = await supabaseAuth.auth.getSession();

        if (sessionError || !session) {
          router.replace("/account/login");
          return;
        }

        const response = await fetch("/api/account/orders", {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
          cache: "no-store",
        });

        if (response.status === 401) {
          router.replace("/account/login");
          return;
        }

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || "Unable to load orders.");
        }

        if (active) {
          setOrders(result.orders ?? []);
        }
      } catch (error) {
        if (active) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load your orders. Please try again.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadOrders();

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSignOut() {
    const { error: signOutError } = await supabaseAuth.auth.signOut();

    if (signOutError) {
      setError("Unable to sign out. Please try again.");
      return;
    }

    router.replace("/account/login");
    router.refresh();
  }

  async function copyOrderNumber(orderNumber: string) {
    try {
      await navigator.clipboard.writeText(orderNumber);
      setCopiedOrder(orderNumber);

      window.setTimeout(() => {
        setCopiedOrder((current) => (current === orderNumber ? "" : current));
      }, 1800);
    } catch {
      setError("Unable to copy the order number.");
    }
  }

  function toggleDetails(orderId: string) {
    setExpandedOrders((current) =>
      current.includes(orderId)
        ? current.filter((id) => id !== orderId)
        : [...current, orderId],
    );
  }

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();

    if (!term) return orders;

    return orders.filter((order) =>
      order.order_number.toLowerCase().includes(term),
    );
  }, [orders, search]);

  return (
    <main className="orders-page">
      <div className="orders-container">
        <header className="orders-heading">
          <p className="orders-eyebrow">PICKLE FUSION</p>
          <h1>My Orders</h1>
          <p>
            Track your orders, view details, and reorder your favourite pickles.
          </p>
        </header>

        <div className="orders-dashboard">
          <aside className="orders-sidebar">
            <h2>My Account</h2>
            <p className="orders-sidebar-description">
              Manage your shopping details.
            </p>

            <nav className="orders-nav">
              <Link href="/account">
                <span className="orders-nav-icon">♙</span>
                My Profile
              </Link>

              <Link href="/account/orders" aria-current="page">
                <span className="orders-nav-icon">▣</span>
                My Orders
              </Link>

              <Link href="/account/addresses">
                <span className="orders-nav-icon">⌖</span>
                Saved Addresses
              </Link>

              <Link href="/account/password">
                <span className="orders-nav-icon">♙</span>
                Change Password
              </Link>
            </nav>

            <div className="orders-sidebar-footer">
              <button type="button" onClick={handleSignOut}>
                <span>↪</span>
                Log Out
              </button>
            </div>
          </aside>

          <section className="orders-content">
            <div className="orders-content-heading">
              <div>
                <h2>
                  Order History <span>({orders.length})</span>
                </h2>
                <p>Your most recent orders appear first.</p>
              </div>

              <label className="orders-search">
                <SearchIcon />
                <input
                  type="search"
                  placeholder="Search by order number..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </label>
            </div>

            {loading && (
              <div className="orders-loading" role="status">
                <span className="orders-spinner" />
                Loading your orders...
              </div>
            )}

            {error && (
              <div className="orders-error" role="alert">
                {error}
              </div>
            )}

            {!loading && !error && orders.length === 0 && (
              <div className="orders-empty">
                <h3>No orders yet</h3>
                <p>
                  Your account-linked orders will appear here after you place an
                  order while signed in.
                </p>
                <Link href="/shop">Start shopping →</Link>
              </div>
            )}

            {!loading &&
              !error &&
              orders.length > 0 &&
              filteredOrders.length === 0 && (
                <div className="orders-empty">
                  <h3>No matching orders</h3>
                  <p>Try searching with another order number.</p>
                </div>
              )}

            {!loading && !error && filteredOrders.length > 0 && (
              <div className="orders-list">
                {filteredOrders.map((order) => {
                  const progress = getProgress(order);
                  const expanded = expandedOrders.includes(order.id);
                  const shippingLabel = getShippingLabel(order);
                  const delivered = progress[3].complete;
                  const cancelled = shippingLabel === "Cancelled";

                  return (
                    <article className="order-card" key={order.id}>
                      <div className="order-card-top">
                        <div className="order-main-info">
                          <div className="order-number-line">
                            <h3>Order #{order.order_number}</h3>

                            <button
                              type="button"
                              className="order-copy-button"
                              title="Copy order number"
                              aria-label="Copy order number"
                              onClick={() =>
                                copyOrderNumber(order.order_number)
                              }
                            >
                              {copiedOrder === order.order_number ? (
                                <CheckIcon />
                              ) : (
                                <CopyIcon />
                              )}
                              <span>
                                {copiedOrder === order.order_number
                                  ? "Copied"
                                  : ""}
                              </span>
                            </button>
                          </div>

                          <p className="order-meta">
                            <CalendarIcon />
                            Placed on{" "}
                            {new Date(order.created_at).toLocaleDateString(
                              "en-IN",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              },
                            )}
                            <span>•</span>
                            {order.items.length} items
                            <span>•</span>
                            {money(order.total)}
                          </p>
                        </div>

                        <div className="order-progress">
                          {progress.map((step) => (
                            <div
                              className={`order-progress-step ${
                                step.complete ? "is-complete" : ""
                              }`}
                              key={step.label}
                            >
                              <span className="order-progress-dot">
                                {step.complete && <CheckIcon />}
                              </span>
                              <span className="order-progress-label">
                                {step.label}
                              </span>
                            </div>
                          ))}
                        </div>

                        <span
                          className={`order-shipping-badge ${
                            delivered ? "is-delivered" : ""
                          } ${cancelled ? "is-cancelled" : ""}`}
                        >
                          <span className="order-shipping-dot" />
                          {shippingLabel}
                        </span>
                      </div>

                      <div className="order-card-bottom">
                        <div className="order-items">
                          {order.items.map((item) => (
                            <div className="order-product" key={item.id}>
                              {item.image_url ? (
                                <Image
                                  src={item.image_url}
                                  alt={item.product_name}
                                  width={42}
                                  height={42}
                                  sizes="42px"
                                  quality={75}
                                  loading="lazy"
                                  className="order-detail-item-image"
                                />
                              ) : (
                                <div className="order-product-image-placeholder">
                                  PF
                                </div>
                              )}

                              <div className="order-product-info">
                                <Link
                                  className="order-product-name"
                                  href={
                                    item.product_slug
                                      ? `/products/${item.product_slug}`
                                      : "/shop"
                                  }
                                >
                                  {item.product_name}
                                </Link>

                                <span className="order-product-weight">
                                  {item.weight || "Product"}
                                </span>

                                <span className="order-product-quantity">
                                  Qty: {item.quantity}
                                  <span>•</span>
                                  {money(item.line_total)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="order-total-area">
                          <span>Total Amount</span>
                          <strong>{money(order.total)}</strong>

                          <div className="order-action-buttons">
                            <button
                              type="button"
                              className="order-details-button"
                              onClick={() => toggleDetails(order.id)}
                              aria-expanded={expanded}
                            >
                              <span>
                                {expanded ? "Hide Details" : "View Details"}
                              </span>
                              <span
                                className={`order-chevron ${expanded ? "is-open" : ""}`}
                              />
                            </button>

                            <Link href="/shop" className="order-reorder-button">
                              <span>↻</span>
                              Reorder
                            </Link>
                          </div>
                        </div>
                      </div>

                      {expanded && (
                        <div className="order-details-expanded">
                          <div className="order-details-grid">
                            {/* Order Info */}
                            <section className="order-detail-section">
                              <h4>Order Info</h4>
                              <div className="order-detail-row">
                                <span>Order Number</span>
                                <strong>#{order.order_number}</strong>
                              </div>
                              <div className="order-detail-row">
                                <span>Order Date</span>
                                <strong>
                                  {new Date(order.created_at).toLocaleString(
                                    "en-IN",
                                    {
                                      day: "2-digit",
                                      month: "short",
                                      year: "numeric",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    },
                                  )}
                                </strong>
                              </div>
                              <div className="order-detail-row">
                                <span>Status</span>
                                <strong>{formatStatus(order.status)}</strong>
                              </div>
                              <div className="order-detail-row">
                                <span>Total Items</span>
                                <strong>
                                  {order.items.reduce(
                                    (sum, item) => sum + item.quantity,
                                    0,
                                  )}
                                </strong>
                              </div>
                            </section>

                            {/* Payment */}
                            <section className="order-detail-section">
                              <h4>Payment</h4>
                              <div className="order-detail-row">
                                <span>Method</span>
                                <strong>Razorpay</strong>
                              </div>
                              <div className="order-detail-row">
                                <span>Status</span>
                                <strong>
                                  {formatStatus(order.payment_status)}
                                </strong>
                              </div>
                              <div className="order-detail-row">
                                <span>Transaction ID</span>
                                <strong className="order-detail-value">
                                  {order.razorpay_payment_id || "Not available"}
                                </strong>
                              </div>
                              <div className="order-detail-row">
                                <span>Payment Order ID</span>
                                <strong className="order-detail-value">
                                  {order.razorpay_order_id || "Not available"}
                                </strong>
                              </div>
                            </section>

                            {/* Shipping */}
                            <section className="order-detail-section">
                              <h4>Shipping</h4>
                              <div className="order-detail-row">
                                <span>Courier</span>
                                <strong>
                                  {order.courier || "Not available"}
                                </strong>
                              </div>
                              <div className="order-detail-row">
                                <span>Status</span>
                                <strong>
                                  {formatStatus(order.shipping_status)}
                                </strong>
                              </div>
                              <div className="order-detail-row">
                                <span>AWB</span>
                                <strong>{order.awb || "Not available"}</strong>
                              </div>
                              <div className="order-detail-row">
                                <span>Shipment ID</span>
                                <strong>
                                  {order.shipment_id || "Not available"}
                                </strong>
                              </div>
                              <div className="order-detail-row">
                                <span>Shipping Charges</span>
                                <strong>{money(order.shipping)}</strong>
                              </div>
                            </section>

                            {/* Delivery Address */}
                            <section className="order-detail-section">
                              <h4>Delivery Address</h4>
                              <strong className="order-address-name">
                                {order.customer?.full_name || "Customer"}
                              </strong>

                              <p className="order-address-text">
                                {[
                                  order.address?.line1,
                                  order.address?.line2,
                                  order.address?.area,
                                  order.address?.city,
                                  order.address?.state,
                                  order.address?.pincode,
                                ]
                                  .filter(Boolean)
                                  .join(", ") || "Address not available"}
                              </p>

                              {order.customer?.phone && (
                                <p className="order-address-contact">
                                  Phone: <strong>{order.customer.phone}</strong>
                                </p>
                              )}

                              {order.customer?.email && (
                                <p className="order-address-contact">
                                  Email: <strong>{order.customer.email}</strong>
                                </p>
                              )}
                            </section>
                          </div>

                          {/* Items and Summary */}
                          <div className="order-details-bottom">
                            <section className="order-detail-section order-detail-items">
                              <h4>Items ({order.items.length})</h4>

                              {order.items.map((item) => (
                                <div
                                  className="order-detail-item"
                                  key={item.id}
                                >
                                  {item.image_url ? (
                                    <Image
                                      src={item.image_url}
                                      alt={item.product_name}
                                      width={42}
                                      height={42}
                                      sizes="42px"
                                      quality={75}
                                      loading="lazy"
                                      className="order-detail-item-image"
                                    />
                                  ) : (
                                    <div className="order-detail-item-placeholder">
                                      PF
                                    </div>
                                  )}

                                  <div className="order-detail-item-info">
                                    <strong>{item.product_name}</strong>
                                    <span>{item.weight || "Product"}</span>
                                  </div>

                                  <span>Qty: {item.quantity}</span>
                                  <strong>{money(item.line_total)}</strong>
                                </div>
                              ))}
                            </section>

                            <section className="order-detail-section order-detail-summary">
                              <h4>Order Summary</h4>

                              <div className="order-detail-row">
                                <span>Subtotal</span>
                                <strong>{money(order.subtotal)}</strong>
                              </div>
                              <div className="order-detail-row">
                                <span>Shipping Charges</span>
                                <strong>{money(order.shipping)}</strong>
                              </div>
                              <div className="order-detail-row">
                                <span>Discount</span>
                                <strong>- {money(order.discount)}</strong>
                              </div>
                              <div className="order-detail-total">
                                <span>Total Amount</span>
                                <strong>{money(order.total)}</strong>
                              </div>
                            </section>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
