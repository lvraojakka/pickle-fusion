"use client";

import { useMemo, useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
type CustomerRow = {
  full_name?: string | null;
  phone?: string | null;
  email?: string | null;
};

type AddressRow = {
  line1?: string | null;
  line2?: string | null;
  area?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | number | null;
};

type ItemRow = {
  id?: string | number;
  order_id?: string | number;
  product_name?: string | null;
  weight?: string | null;
  quantity?: number | string | null;
  unit_price?: number | string | null;
  line_total?: number | string | null;
};

type OrderRow = {
  id?: string | number;
  order_number?: string | null;
  customer_id?: string | number | null;
  address_id?: string | number | null;
  status?: string | null;
  shipping_status?: string | null;
  payment_status?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  subtotal?: number | string | null;
  discount?: number | string | null;
  shipping?: number | string | null;
  total?: number | string | null;
};

type OrdersSectionProps = {
  rows: OrderRow[];
  customerById: ReadonlyMap<string, CustomerRow>;
  addressById: ReadonlyMap<string, AddressRow>;
  itemsByOrder: ReadonlyMap<string, readonly ItemRow[] | null | undefined>;
  error: unknown;
  updateOrderStatus: (formData: FormData) => void | Promise<void>;
};

const FLOW = [
  "PENDING",
  "PAID",
  "CONFIRMED",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
];

const ORDER_STATUSES = [
  "PENDING",
  "PAYMENT_PENDING",
  "PAID",
  "CONFIRMED",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
  "REFUND_PENDING",
  "REFUNDED",
];

const SHIPPING_STATUSES = [
  "PENDING",
  "READY_TO_SHIP",
  "SHIPPED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

function text(value: unknown, fallback = "—"): string {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number") return String(value);
  return fallback;
}

function amount(value: unknown): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

function money(value: unknown): string {
  return `₹${amount(value).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function statusText(value: unknown): string {
  return text(value, "PENDING").replaceAll("_", " ");
}

function dateText(value: unknown): string {
  if (typeof value !== "string" || !value) return "Date unavailable";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function addressText(address: AddressRow | undefined): string {
  if (!address) return "Address details unavailable";

  return (
    [
      address.line1,
      address.line2,
      address.area,
      address.city,
      address.state,
      address.pincode,
    ]
      .filter((value) => typeof value === "string" || typeof value === "number")
      .map(String)
      .filter((value) => value.trim().length > 0)
      .join(", ") || "Address details unavailable"
  );
}

function normalized(value: unknown): string {
  return text(value, "").toLowerCase().trim();
}

function paymentStatusKey(value: unknown): string {
  const status = text(value, "PENDING").trim().toUpperCase();

  if (status === "REFUNDED") return "REFUNDED";
  if (status === "PARTIALLY_REFUNDED") return "PARTIALLY_REFUNDED";

  return status;
}

function SaveOrderButton() {
  const { pending } = useFormStatus();

  return (
    <button type="submit" className="pf-save-button" disabled={pending}>
      {pending ? (
        <>
          <span className="pf-spinner" />
          Saving...
        </>
      ) : (
        "Save changes"
      )}
    </button>
  );
}
export default function OrdersSection({
  rows,
  customerById,
  addressById,
  itemsByOrder,
  error,
  updateOrderStatus,
}: OrdersSectionProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [dateFilter, setDateFilter] = useState("ALL");
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const ORDERS_PER_PAGE = 5;

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, paymentFilter, dateFilter]);
  const [expandedOrders, setExpandedOrders] = useState<Set<string>>(
    () => new Set(),
  );

  const pendingCount = rows.filter(
    (row) => paymentStatusKey(row.payment_status) === "PENDING",
  ).length;

  const processingCount = rows.filter((row) =>
    ["CONFIRMED", "PROCESSING", "PACKED"].includes(text(row.status, "")),
  ).length;

  const deliveredCount = rows.filter(
    (row) => text(row.status, "") === "DELIVERED",
  ).length;

  const filteredRows = useMemo(() => {
    const query = search.toLowerCase().trim();
    const now = new Date();

    const sortedRows = [...rows].sort((a, b) => {
      const dateA = new Date(a.updated_at || a.created_at || 0).getTime();
      const dateB = new Date(b.updated_at || b.created_at || 0).getTime();
      return dateB - dateA;
    });

    return sortedRows.filter((row) => {
      const id = String(row.id ?? "");
      const customer = customerById.get(String(row.customer_id ?? ""));
      const items = itemsByOrder.get(id) ?? [];

      const searchable = [
        row.order_number,
        customer?.full_name,
        customer?.phone,
        customer?.email,
        ...items.map((item) => item.product_name),
      ]
        .map(normalized)
        .join(" ");

      if (query && !searchable.includes(query)) return false;

      if (
        statusFilter !== "ALL" &&
        text(row.status, "").toUpperCase() !== statusFilter
      ) {
        return false;
      }

      if (
        paymentFilter !== "ALL" &&
        paymentStatusKey(row.payment_status) !== paymentFilter
      ) {
        return false;
      }

      if (dateFilter !== "ALL") {
        const created = new Date(
          typeof row.created_at === "string" ? row.created_at : "",
        );

        if (Number.isNaN(created.getTime())) return false;

        if (dateFilter === "TODAY") {
          if (created.toDateString() !== now.toDateString()) {
            return false;
          }
        } else if (dateFilter === "7D") {
          const cutoff = new Date(now);
          cutoff.setDate(cutoff.getDate() - 7);
          if (created < cutoff) return false;
        } else if (dateFilter === "30D") {
          const cutoff = new Date(now);
          cutoff.setDate(cutoff.getDate() - 30);
          if (created < cutoff) return false;
        }
      }

      return true;
    });
  }, [
    rows,
    search,
    statusFilter,
    paymentFilter,
    dateFilter,
    customerById,
    itemsByOrder,
  ]);
  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / ORDERS_PER_PAGE),
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedRows = filteredRows.slice(
    (safeCurrentPage - 1) * ORDERS_PER_PAGE,
    safeCurrentPage * ORDERS_PER_PAGE,
  );

  function toggleOrder(id: string) {
    setExpandedOrders((previous) => {
      const next = new Set(previous);

      if (next.has(id)) next.delete(id);
      else next.add(id);

      return next;
    });
  }

  function exportOrders() {
    const headers = [
      "Order number",
      "Date",
      "Customer",
      "Phone",
      "Email",
      "Address",
      "Items",
      "Payment status",
      "Order status",
      "Shipping status",
      "Subtotal",
      "Discount",
      "Shipping",
      "Total",
    ];

    const escapeCsv = (value: unknown) =>
      `"${String(value ?? "").replaceAll('"', '""')}"`;

    const csvRows = filteredRows.map((row) => {
      const customer = customerById.get(String(row.customer_id ?? ""));
      const address = addressById.get(String(row.address_id ?? ""));
      const items = itemsByOrder.get(String(row.id ?? "")) ?? [];

      return [
        row.order_number,
        row.created_at,
        customer?.full_name,
        customer?.phone,
        customer?.email,
        addressText(address),
        items
          .map(
            (item) =>
              `${text(item.product_name)} (${text(item.weight)}, qty ${amount(item.quantity)})`,
          )
          .join("; "),
        row.payment_status,
        row.status,
        row.shipping_status,
        row.subtotal,
        row.discount,
        row.shipping,
        row.total,
      ]
        .map(escapeCsv)
        .join(",");
    });

    const csv = [headers.map(escapeCsv).join(","), ...csvRows].join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "pickle-fusion-orders.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="pf-orders">
      <header className="pf-orders-header">
        <div className="pf-orders-stats">
          <div className="pf-stat">
            <span className="pf-stat-icon pf-icon-green">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="9" cy="20" r="1.5" />
                <circle cx="18" cy="20" r="1.5" />
                <path d="M2 3h2l3 12h12l3-9H5" />
              </svg>
            </span>
            <div>
              <span>Total orders</span>
              <strong>{rows.length}</strong>
            </div>
          </div>

          <div className="pf-stat">
            <span className="pf-stat-icon pf-icon-amber">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="M3 9h18M7 14h4" />
              </svg>
            </span>
            <div>
              <span>Pending payment</span>
              <strong>{pendingCount}</strong>
            </div>
          </div>

          <div className="pf-stat">
            <span className="pf-stat-icon pf-icon-blue">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="3" />
                <path d="m19 13 2 1-2 4-2-1-2 1v2H9v-2l-2-1-2 1-2-4 2-1v-2l-2-1 2-4 2 1 2-1V4h6v2l2 1 2-1 2 4-2 1z" />
              </svg>
            </span>
            <div>
              <span>Processing</span>
              <strong>{processingCount}</strong>
            </div>
          </div>

          <div className="pf-stat">
            <span className="pf-stat-icon pf-icon-green">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 6h12v12H3zM15 10h4l3 4v4h-7z" />
                <circle cx="7.5" cy="19" r="1.5" />
                <circle cx="18.5" cy="19" r="1.5" />
              </svg>
            </span>
            <div>
              <span>Delivered</span>
              <strong>{deliveredCount}</strong>
            </div>
          </div>
        </div>
      </header>

      <div className="pf-orders-toolbar">
        <label className="pf-search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.8" />
            <path d="m16 16 5 5" />
          </svg>
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setCurrentPage(1);;
            }}
            placeholder="Search order ID, customer or phone"
            aria-label="Search orders"
          />
        </label>

        <select
          value={paymentFilter}
          onChange={(event) => {
            setPaymentFilter(event.target.value);
            setCurrentPage(1);;
          }}
          aria-label="Filter by payment status"
        >
          <option value="ALL">All payment statuses</option>
          <option value="PENDING">Payment pending</option>
          <option value="PAID">Payment paid</option>
          <option value="FAILED">Payment failed</option>
          <option value="REFUNDED">Refunded</option>
          <option value="PARTIALLY_REFUNDED">Partially refunded</option>
        </select>

        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setCurrentPage(1);;
          }}
          aria-label="Filter by order status"
        >
          <option value="ALL">All order statuses</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status.replaceAll("_", " ")}
            </option>
          ))}
        </select>

        <select
          value={dateFilter}
          onChange={(event) => {
            setDateFilter(event.target.value);
            setCurrentPage(1);;
          }}
          aria-label="Filter by date"
        >
          <option value="ALL">All dates</option>
          <option value="TODAY">Today</option>
          <option value="7D">Last 7 days</option>
          <option value="30D">Last 30 days</option>
        </select>

        <button
          type="button"
          className="pf-export-button"
          onClick={exportOrders}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4" />
          </svg>
          Export orders
        </button>
      </div>

      {error ? (
        <div className="pf-orders-message pf-orders-error">
          Orders could not be loaded. Confirm the database tables exist and
          administrator permissions allow reading them.
        </div>
      ) : filteredRows.length === 0 ? (
        <div className="pf-orders-message">
          <strong>No matching orders</strong>
          <p>Try changing your search or filters.</p>
        </div>
      ) : (
        <div className="pf-orders-list">
          {paginatedRows.map((row, index) => {
            const id = String(row.id ?? index);
            const current = text(row.status, "PENDING");
            const shippingStatus = text(row.shipping_status, "PENDING");
            const customer = customerById.get(String(row.customer_id ?? ""));
            const address = addressById.get(String(row.address_id ?? ""));
            const items = itemsByOrder.get(id) ?? [];
            const expanded = expandedOrders.has(id);
            const activeAt =
              current === "PAYMENT_PENDING"
                ? 0
                : current === "OUT_FOR_DELIVERY"
                  ? 5
                  : FLOW.indexOf(current);
            const terminal = [
              "CANCELLED",
              "REFUND_PENDING",
              "REFUNDED",
            ].includes(current);
            const rawPaymentStatus = paymentStatusKey(row.payment_status);
            const paymentState =
              {
                PENDING: "pending",
                PAID: "success",
                FAILED: "failed",
                REFUNDED: "refunded",
                PARTIALLY_REFUNDED: "partially-refunded",
              }[rawPaymentStatus] ?? "pending";

            const paymentLabel = {
              pending: "PAYMENT PENDING",
              success: "PAYMENT SUCCESS",
              failed: "PAYMENT FAILED",
              refunded: "PAYMENT REFUNDED",
              "partially-refunded": "PARTIALLY REFUNDED",
            }[paymentState];

            return (
              <article className="pf-order-card" key={id}>
                <div className="pf-order-top">
                  <div className="pf-order-reference">
                    <h2>
                      # {text(row.order_number, id)}
                      <button
  type="button"
  className="pf-copy-button"
  title="Copy order number"
  onClick={async () => {
    await navigator.clipboard.writeText(text(row.order_number, id));
    setCopiedOrderId(id);
    setTimeout(() => setCopiedOrderId(null), 1500);
  }}
>
  {copiedOrderId === id ? "✓" : (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="8" y="7" width="12" height="14" rx="2" />
      <path d="M16 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3" />
    </svg>
  )}
</button>
                    </h2>
                    <p>Placed on {dateText(row.created_at)}</p>
                  </div>

                  <div className="pf-order-top-right">
                    <span
                      className={`pf-payment-badge pf-payment-${paymentState}`}
                    >
                      <span className="pf-payment-dot" />
                      {paymentLabel}
                    </span>

                    <div className="pf-order-grand-total">
                      <span>Total</span>
                      <strong>{money(row.total)}</strong>
                    </div>

                    <button
                      type="button"
                      className="pf-expand-button"
                      aria-label={expanded ? "Collapse order" : "Expand order"}
                      aria-expanded={expanded}
                      onClick={() => toggleOrder(id)}
                    >
                      <svg
                        className={expanded ? "pf-chevron-up" : ""}
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <path d="m7 10 5 5 5-5" />
                      </svg>
                    </button>
                  </div>
                </div>

                {expanded ? (
                  <div className="pf-order-expanded">
                    <div className="pf-order-details">
                      <section className="pf-detail-section">
                        <h3>
                          <span className="pf-detail-symbol">♙</span>
                          Customer
                        </h3>
                        <p className="pf-detail-primary">
                          {text(
                            customer?.full_name,
                            "Customer details unavailable",
                          )}
                        </p>
                        {customer?.phone && (
                          <p>
                            <a href={`tel:${customer.phone}`}>
                              {customer.phone}
                            </a>
                          </p>
                        )}
                        {customer?.email && <p>{customer.email}</p>}
                      </section>

                      <section className="pf-detail-section">
                        <h3>
                          <span className="pf-detail-symbol">⌖</span>
                          Delivery address
                        </h3>
                        <p>{addressText(address)}</p>
                      </section>

                      <section className="pf-detail-section pf-payment-details">
                        <h3>
                          <span className="pf-detail-symbol">▤</span>
                          Payment details
                        </h3>
                        <p>
                          Payment:{" "}
                          <strong>{statusText(row.payment_status)}</strong>
                        </p>
                        <p>Subtotal: {money(row.subtotal)}</p>
                        <p>Discount: {money(row.discount)}</p>
                        <p>Shipping: {money(row.shipping)}</p>
                        <p className="pf-total-line">
                          Total: {money(row.total)}
                        </p>
                      </section>
                    </div>

                    <section className="pf-items-section">
                      <div className="pf-items-heading">
                        <h3>Items</h3>
                        <span>
                          {items.length} {items.length === 1 ? "item" : "items"}
                        </span>
                      </div>

                      {items.length ? (
                        <div className="pf-items-table-wrap">
                          <table className="pf-items-table">
                            <thead>
                              <tr>
                                <th>#</th>
                                <th>Product name</th>
                                <th>Weight</th>
                                <th>Quantity</th>
                                <th>Unit price</th>
                                <th>Line total</th>
                              </tr>
                            </thead>
                            <tbody>
                              {items.map((item, itemIndex) => (
                                <tr key={String(item.id ?? itemIndex)}>
                                  <td>{itemIndex + 1}</td>
                                  <td className="pf-product-name">
                                    {text(item.product_name, "Product")}
                                  </td>
                                  <td>{text(item.weight)}</td>
                                  <td>{amount(item.quantity)}</td>
                                  <td>{money(item.unit_price)}</td>
                                  <td className="pf-line-total">
                                    {money(
                                      item.line_total ??
                                        amount(item.unit_price) *
                                          amount(item.quantity),
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                            <tfoot>
                              <tr>
                                <td colSpan={5}>Subtotal</td>
                                <td>{money(row.subtotal)}</td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      ) : (
                        <p className="pf-no-items">
                          Order items are unavailable.
                        </p>
                      )}
                    </section>

                    <div
                      className={`pf-order-timeline ${
                        terminal ? "pf-timeline-terminal" : ""
                      }`}
                      aria-label={`Order progress: ${statusText(current)}`}
                    >
                      {FLOW.map((step, stepIndex) => (
                        <div
                          className={`pf-timeline-step ${
                            !terminal && activeAt >= stepIndex
                              ? "is-complete"
                              : ""
                          }`}
                          key={step}
                        >
                          <span className="pf-timeline-number">
                            {stepIndex + 1}
                          </span>
                          <small>{step}</small>
                        </div>
                      ))}
                    </div>

                    {terminal && (
                      <p className="pf-terminal-note">
                        This order is {statusText(current).toLowerCase()}.
                      </p>
                    )}

                    <form action={updateOrderStatus} className="pf-order-form">
                      <input type="hidden" name="id" value={id} />

                      <label>
                        <span>Order status</span>
                        <select name="status" defaultValue={current}>
                          {!ORDER_STATUSES.includes(
                            current as (typeof ORDER_STATUSES)[number],
                          ) && <option value={current}>{current}</option>}
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label>
                        <span>Shipping status</span>
                        <select
                          name="shipping_status"
                          defaultValue={shippingStatus}
                        >
                          {!SHIPPING_STATUSES.includes(
                            shippingStatus as (typeof SHIPPING_STATUSES)[number],
                          ) && (
                            <option value={shippingStatus}>
                              {shippingStatus}
                            </option>
                          )}
                          {SHIPPING_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </label>

                      <SaveOrderButton />
                    </form>
                  </div>
                ) : (
                  <div className="pf-order-collapsed-summary">
                    <span>
                      {items.length} {items.length === 1 ? "item" : "items"}
                    </span>
                    <span>
                      {text(customer?.full_name, "Customer unavailable")}
                    </span>
                    <span>{statusText(row.shipping_status)}</span>
                    <button type="button" onClick={() => toggleOrder(id)}>
                      View details
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {filteredRows.length > 0 && (
        <nav className="pf-pagination" aria-label="Order pages">
          <span className="pf-pagination-info">
            Showing {(safeCurrentPage - 1) * ORDERS_PER_PAGE + 1}
            {"–"}
            {Math.min(safeCurrentPage * ORDERS_PER_PAGE, filteredRows.length)}
            {" of "}
            {filteredRows.length} orders
          </span>

          <div className="pf-pagination-controls">
            <button
              type="button"
              className="pf-page-button"
              disabled={safeCurrentPage === 1}
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, index) => index + 1).map(
              (page) => (
                <button
                  key={page}
                  type="button"
                  className={`pf-page-button ${
                    safeCurrentPage === page ? "is-current" : ""
                  }`}
                  aria-current={safeCurrentPage === page ? "page" : undefined}
                  onClick={() => setCurrentPage(page)}
                >
                  {page}
                </button>
              ),
            )}

            <button
              type="button"
              className="pf-page-button"
              disabled={safeCurrentPage >= totalPages}
              onClick={() =>
                setCurrentPage((page) => Math.min(totalPages, page + 1))
              }
            >
              Next
            </button>
          </div>
        </nav>
      )}
    </section>
  );
}
