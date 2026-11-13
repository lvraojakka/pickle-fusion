
"use client";

import { useMemo, useState } from "react";


type Customer = Record<string, unknown>;

type CustomerOrder = {
  id: string | number;
  customer_id: string | number | null;
  created_at: string;
  total?: number | string | null;
};

type CustomersPageProps = {
  rows: Customer[];
  orders: CustomerOrder[];
  error: boolean;
  deleteCustomer: (formData: FormData) => void | Promise<void>;
};

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function id(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }
  return "";
}

function formatDate(value: string): string {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatTime(value: string): string {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export default function CustomersPage({
  rows,
  orders,
  error,
  deleteCustomer,
}: CustomersPageProps) {
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    const now = new Date();

    return rows.filter((customer) => {
      const matchesSearch = [
        text(customer.full_name),
        text(customer.email),
        text(customer.phone),
      ].some((value) => value.toLowerCase().includes(query));

      if (!matchesSearch) return false;

      const createdAt = text(customer.created_at);
      const created = new Date(createdAt);

      if (dateFilter === "all") return true;
      if (!createdAt || Number.isNaN(created.getTime())) return false;

      const today = new Date(now);
      today.setHours(0, 0, 0, 0);

      if (dateFilter === "today") {
        return created >= today && created <= now;
      }

      const days = dateFilter === "7days" ? 7 : 30;
      const cutoff = new Date(now);
      cutoff.setDate(cutoff.getDate() - days);

      return created >= cutoff && created <= now;
    });
  }, [rows, search, dateFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / pageSize)
  );
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  const visibleRows = filteredRows.slice(
    startIndex,
    startIndex + pageSize
  );

  const newCustomers = rows.filter((customer) => {
    const created = new Date(text(customer.created_at)).getTime();
    const now = Date.now();

    return (
      Number.isFinite(created) &&
      created >= now - 30 * 24 * 60 * 60 * 1000 &&
      created <= now
    );
  }).length;

  // Assumes orders have customer_id and created_at fields.
  function getCustomerOrders(customerId: string) {
    return orders.filter(
      (order) => id(order.customer_id) === customerId
    );
  }

  function getLastOrder(customerId: string): string {
    const customerOrders = getCustomerOrders(customerId);

    const latest = customerOrders
      .map((order) => text(order.created_at))
      .filter(Boolean)
      .sort(
        (a, b) => new Date(b).getTime() - new Date(a).getTime()
      )[0];

    return latest || "";
  }

  function exportCsv() {
    const headers = [
      "Customer",
      "Email",
      "Phone",
      "Joined On",
      "Total Orders",
      "Last Order",
    ];

    const csvRows = filteredRows.map((customer) => {
      const customerId = id(customer.id);
      const lastOrder = getLastOrder(customerId);

      return [
        text(customer.full_name),
        text(customer.email),
        text(customer.phone),
        text(customer.created_at),
        String(getCustomerOrders(customerId).length),
        lastOrder,
      ];
    });

    const escapeCsv = (value: string) =>
      `"${value.replace(/"/g, '""')}"`;

    const csv = [headers, ...csvRows]
      .map((row) => row.map(escapeCsv).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "pickle-fusion-customers.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="customers-page">
 

      <div className="customers-stats">
        <article className="customer-stat-card">
          <div className="customer-stat-icon green">♙</div>
          <div>
            <p>Total Customers</p>
            <strong>{rows.length}</strong>
          </div>
        </article>

        <article className="customer-stat-card">
          <div className="customer-stat-icon yellow">＋</div>
          <div>
            <p>New Customers (30 days)</p>
            <strong>{newCustomers}</strong>
          </div>
        </article>

        <article className="customer-stat-card">
          <div className="customer-stat-icon pink">✓</div>
          <div>
            <p>Total Orders</p>
            <strong>{orders.length}</strong>
          </div>
        </article>
      </div>

      <div className="customers-table-card">
        <div className="customers-toolbar">
          <label className="customers-search">
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Search by name or email..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </label>

          <select
            className="customers-date-filter"
            aria-label="Filter customers by join date"
            value={dateFilter}
            onChange={(event) => {
              setDateFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="all">All time</option>
            <option value="today">Today</option>
            <option value="7days">Last 7 days</option>
            <option value="30days">Last 30 days</option>
          </select>

          <span className="customers-count">
            {filteredRows.length} customers
          </span>
                 <button
          type="button"
          className="customers-export-button"
          onClick={exportCsv}
        >
          <span
            className="customers-export-icon"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3v11" />
              <path d="m8 10 4 4 4-4" />
              <path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3" />
            </svg>
          </span>
          Export Customers
        </button>
         
        </div>

        {error ? (
          <div className="customers-message error">
            Customers could not be loaded. Check database permissions.
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="customers-message">
            No matching customers found.
          </div>
        ) : (
          <>
            <div className="customers-table-scroll">
              <table className="customers-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Customer</th>
                    <th>Email</th>
                    <th>Joined On</th>
                    <th>Total Orders</th>
                    <th>Last Order</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleRows.map((customer, index) => {
                    const customerId = id(customer.id);
                    const name =
                      text(customer.full_name).trim() ||
                      "Unnamed Customer";
                    const initials = name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")
                      .toUpperCase();

                    const lastOrder = getLastOrder(customerId);
                    const orderCount =
                      getCustomerOrders(customerId).length;
                    const joinedAt = text(customer.created_at);

                    return (
                      <tr key={customerId || `customer-${index}`}>
                        <td className="customer-row-number">
                          {startIndex + index + 1}
                        </td>

                        <td>
                          <div className="customer-identity">
                            <span className="customer-avatar">
                              {initials || "C"}
                            </span>
                            <strong>{name}</strong>
                          </div>
                        </td>

                        <td className="customer-email">
                          {text(customer.email) || "—"}
                        </td>

                        <td className="customer-joined">
                          {formatDate(joinedAt)}
                          <span className="customer-date-time">
                            {formatTime(joinedAt)}
                          </span>
                        </td>

                        <td>
                          <span className="customer-order-count">
                            {orderCount}
                          </span>
                        </td>

                        <td className="customer-joined">
                          {lastOrder ? formatDate(lastOrder) : "—"}
                          {lastOrder && (
                            <span className="customer-date-time">
                              {formatTime(lastOrder)}
                            </span>
                          )}
                        </td>

                        <td>
                          {customerId ? (
                            <form action={deleteCustomer}>
                              <input
                                type="hidden"
                                name="id"
                                value={customerId}
                              />
                              <button
                                type="submit"
                                className="customer-delete-button"
                              >
                                Delete
                              </button>
                            </form>
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="customers-pagination">
              <span>
                Showing {startIndex + 1}–
                {Math.min(
                  startIndex + pageSize,
                  filteredRows.length
                )}{" "}
                of {filteredRows.length} customers
              </span>

              <div className="customers-page-buttons">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() =>
                    setPage((value) => Math.max(1, value - 1))
                  }
                  aria-label="Previous page"
                >
                  ‹
                </button>

                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1
                ).map((pageNumber) => (
                  <button
                    type="button"
                    key={pageNumber}
                    className={
                      currentPage === pageNumber ? "active" : ""
                    }
                    aria-current={
                      currentPage === pageNumber ? "page" : undefined
                    }
                    onClick={() => setPage(pageNumber)}
                  >
                    {pageNumber}
                  </button>
                ))}

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() =>
                    setPage((value) =>
                      Math.min(totalPages, value + 1)
                    )
                  }
                  aria-label="Next page"
                >
                  ›
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
