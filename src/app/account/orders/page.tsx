
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { supabaseAuth } from "@/lib/supabase/supabase-client";

type OrderItem = {
  id: string;
  product_name: string;
  weight: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
};

type Order = {
  id: string;
  order_number: string;
  status: string;
  payment_status: string;
  shipping_status: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  created_at: string;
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

export default function OrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
              : "Unable to load your orders. Please try again."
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

  return (
    <main className="account-page">
      <div className="account-container">
        <header className="account-heading">
          <p className="account-eyebrow">PICKLE FUSION</p>
          <h1>My Orders</h1>
          <p>View your purchases and track their progress.</p>
        </header>

        <div className="account-dashboard">
          <aside className="account-sidebar">
            <h2>My Account</h2>
            <p>Manage your shopping details.</p>

            <nav className="account-nav">
  <Link href="/account">
    My Profile
  </Link>

  <Link href="/account/orders" aria-current="page">
    My Orders
  </Link>

  <Link
    href="/account/addresses"
  >
    Saved Addresses
  </Link>

  <Link href="/account/password">
    Change Password
  </Link>
</nav>

<div className="account-sidebar-footer">
  <button type="button" onClick={handleSignOut}>
    Log Out
  </button>
</div>
          </aside>

          <section className="account-panel">
            <h2>Order History</h2>
            <p>Your most recent orders appear first.</p>

            {loading && (
              <p role="status">Loading your orders...</p>
            )}

            {error && (
              <div
                className="account-message account-message--error"
                role="alert"
              >
                {error}
              </div>
            )}

            {!loading && !error && orders.length === 0 && (
              <div className="account-empty">
                <h3>No orders yet</h3>
                <p>
                  Your account-linked orders will appear here after
                  you place an order while signed in.
                </p>
                <Link className="button" href="/shop">
                  Start shopping
                </Link>
              </div>
            )}

            {!loading && !error && orders.length > 0 && (
              <div className="account-list">
                {orders.map((order) => (
                  <article className="account-list-item" key={order.id}>
                    <h3>Order #{order.order_number}</h3>

                    <p>
                      Placed on{" "}
                      {new Date(order.created_at).toLocaleDateString(
                        "en-IN",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        }
                      )}
                    </p>

                    <p>
                      <strong>Order status:</strong>{" "}
                      {formatStatus(order.status)}
                    </p>

                    <p>
                      <strong>Payment:</strong>{" "}
                      {formatStatus(order.payment_status)}
                    </p>

                    <p>
                      <strong>Shipping:</strong>{" "}
                      {formatStatus(order.shipping_status)}
                    </p>

                    <div className="account-list">
                      {order.items.map((item) => (
                        <div key={item.id}>
                          <p>
                            <strong>{item.product_name}</strong>
                            {item.weight ? ` · ${item.weight}` : ""}
                          </p>
                          <p>
                            Quantity: {item.quantity} ·{" "}
                            {money(item.line_total)}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="account-list-item-actions">
                      <strong>Total: {money(order.total)}</strong>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
