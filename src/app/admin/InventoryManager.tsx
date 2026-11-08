
"use client";

import { useEffect, useMemo, useState } from "react";
import Pagination from "./Pagination";

export type InventoryRow = {
  id: unknown;
  weight: unknown;
  sku: unknown;
  stock_quantity: unknown;
  price: unknown;
  updated_at?: string | null;
  product?: {
    name?: unknown;
    image_url?: unknown;
  } | null;
};

type Props = {
  rows: InventoryRow[];
  saveAllInventoryStock: (formData: FormData) => void;
};

const ITEMS_PER_PAGE = 5;

export function InventoryManager({
  rows,
  saveAllInventoryStock,
}: Props) {
  const [search, setSearch] = useState("");
  const [productFilter, setProductFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [bulkStock, setBulkStock] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(1);

  const [stockValues, setStockValues] = useState<Record<string, string>>(
    () => {
      const initial: Record<string, string> = {};

      for (const row of rows) {
        initial[String(row.id)] =
          row.stock_quantity === null ||
          row.stock_quantity === undefined
            ? ""
            : String(row.stock_quantity);
      }

      return initial;
    }
  );

  function exportInventory() {
    const headers = [
      "Product",
      "Variant",
      "Price",
      "Current Stock",
      "Status",
    ];

    const csvRows = filteredRows.map((row) => {
      const productName = getProductName(row);
      const stock = getStock(row);
      const status = getStatus(stock);

      return [
        productName,
        String(row.weight ?? ""),
        String(row.price ?? ""),
        stock === null ? "" : String(stock),
        status.label,
      ];
    });

    const csv = [headers, ...csvRows]
      .map((row) =>
        row
          .map((value) => {
            const escaped = String(value).replace(/"/g, '""');
            return `"${escaped}"`;
          })
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = `pickle-fusion-inventory-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
  }

  const products = useMemo(() => {
    return Array.from(
      new Set(
        rows
          .map((row) =>
            row.product && typeof row.product === "object"
              ? String(row.product.name ?? "")
              : ""
          )
          .filter(Boolean)
      )
    ).sort();
  }, [rows]);

  const getProductName = (row: InventoryRow) => {
    if (row.product && typeof row.product === "object") {
      return String(row.product.name ?? "Unknown product");
    }

    return "Unknown product";
  };

  const getStock = (row: InventoryRow) => {
    const value = stockValues[String(row.id)];

    if (value === "") return null;

    const number = Number(value);

    return Number.isFinite(number) ? number : null;
  };

  const getStatus = (stock: number | null) => {
    if (stock === null) {
      return {
        label: "Not tracked",
        className: "inventory-status-neutral",
      };
    }

    if (stock === 0) {
      return {
        label: "Out of stock",
        className: "inventory-status-danger",
      };
    }

    if (stock <= 5) {
      return {
        label: "Low stock",
        className: "inventory-status-warning",
      };
    }

    return {
      label: "In stock",
      className: "inventory-status-good",
    };
  };

  const filteredRows = rows.filter((row) => {
    const productName = getProductName(row);
    const stock = getStock(row);

    const matchesSearch =
      !search ||
      productName.toLowerCase().includes(search.toLowerCase()) ||
      String(row.weight ?? "")
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesProduct =
      productFilter === "all" || productName === productFilter;

    const status = getStatus(stock);

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "in" && status.label === "In stock") ||
      (statusFilter === "low" && status.label === "Low stock") ||
      (statusFilter === "out" && status.label === "Out of stock") ||
      (statusFilter === "untracked" &&
        status.label === "Not tracked");

    return matchesSearch && matchesProduct && matchesStatus;
  });

  // Pagination
  const totalPages = Math.ceil(
    filteredRows.length / ITEMS_PER_PAGE
  );

  const safeCurrentPage = Math.min(
    currentPage,
    Math.max(totalPages, 1)
  );

  const paginatedRows = filteredRows.slice(
    (safeCurrentPage - 1) * ITEMS_PER_PAGE,
    safeCurrentPage * ITEMS_PER_PAGE
  );

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [search, productFilter, statusFilter]);

  const trackedRows = rows.filter((row) => getStock(row) !== null);

  const inStock = trackedRows.filter(
    (row) => Number(getStock(row)) > 5
  ).length;

  const lowStock = trackedRows.filter((row) => {
    const stock = Number(getStock(row));
    return stock > 0 && stock <= 5;
  }).length;

  const outOfStock = trackedRows.filter(
    (row) => Number(getStock(row)) === 0
  ).length;

  const allVisibleSelected =
    filteredRows.length > 0 &&
    filteredRows.every((row) => selected.has(String(row.id)));

  const selectedCount = selected.size;

  function toggleRow(id: string) {
    setSelected((current) => {
      const next = new Set(current);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  }

  function toggleAllVisible() {
    setSelected((current) => {
      const next = new Set(current);

      if (allVisibleSelected) {
        filteredRows.forEach((row) => {
          next.delete(String(row.id));
        });
      } else {
        filteredRows.forEach((row) => {
          next.add(String(row.id));
        });
      }

      return next;
    });
  }

  function updateStock(id: string, value: string) {
    setStockValues((current) => ({
      ...current,
      [id]: value,
    }));
  }

  function applyBulkStock() {
    if (
      !selected.size ||
      bulkStock === "" ||
      !/^\d+$/.test(bulkStock)
    ) {
      return;
    }

    setStockValues((current) => {
      const next = { ...current };

      selected.forEach((id) => {
        next[id] = bulkStock;
      });

      return next;
    });
  }

  function clearSelectedStock() {
    setStockValues((current) => {
      const next = { ...current };

      selected.forEach((id) => {
        next[id] = "0";
      });

      return next;
    });
  }

  return (
    <section className="inventory-page">

      {/* SUMMARY */}
      <div className="inventory-summary">
        <div className="inventory-summary-card">
          <div className="inventory-summary-icon">◇</div>

          <div>
            <span>Total variants</span>
            <strong>{rows.length}</strong>
            <small>Across {products.length} products</small>
          </div>
        </div>

        <div className="inventory-summary-card inventory-summary-green">
          <div className="inventory-summary-icon">✓</div>

          <div>
            <span>In stock</span>
            <strong>{inStock}</strong>
            <small>Stock &gt; 5</small>
          </div>
        </div>

        <div className="inventory-summary-card inventory-summary-yellow">
          <div className="inventory-summary-icon">!</div>

          <div>
            <span>Low stock</span>
            <strong>{lowStock}</strong>
            <small>Stock ≤ 5</small>
          </div>
        </div>

        <div className="inventory-summary-card inventory-summary-red">
          <div className="inventory-summary-icon">×</div>

          <div>
            <span>Out of stock</span>
            <strong>{outOfStock}</strong>
            <small>Stock = 0</small>
          </div>
        </div>
      </div>

      {/* INVENTORY TABLE */}
      <form
        action={saveAllInventoryStock}
        className="inventory-table-card"
      >
        {/* TOOLBAR */}
        <div className="inventory-toolbar">
          <div className="inventory-toolbar-title">
            <h2>All Variants</h2>

            <span className="inventory-count-badge">
              {filteredRows.length} variants
            </span>
          </div>

          <div className="inventory-filters">
            <div className="inventory-search">
              <span>⌕</span>

              <input
                type="search"
                placeholder="Search products..."
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />
            </div>

            <select
              value={productFilter}
              onChange={(event) =>
                setProductFilter(event.target.value)
              }
            >
              <option value="all">All products</option>

              {products.map((product) => (
                <option key={product} value={product}>
                  {product}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="all">All status</option>
              <option value="in">In stock</option>
              <option value="low">Low stock</option>
              <option value="out">Out of stock</option>
              <option value="untracked">Not tracked</option>
            </select>
            <button
          type="button"
          className="inventory-export-button"
          onClick={exportInventory}
        >
          <span
            className="inventory-export-icon"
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
          Export Inventory
        </button>
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="admin-empty">
            No inventory records found.
          </div>
        ) : (
          <>
            {/* TABLE HEADER */}
            <div className="inventory-table-header">
              <div>
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleAllVisible}
                  aria-label="Select all visible variants"
                />
              </div>

              <div>PRODUCT</div>
              <div>VARIANT</div>
              <div>PRICE</div>
              <div>CURRENT STOCK</div>
              <div>NEW STOCK</div>
              <div>STATUS</div>
              <div />
            </div>

            {/* TABLE ROWS */}
            <div className="inventory-table-body">
              {filteredRows.length === 0 ? (
                <div className="inventory-no-results">
                  No variants match your filters.
                </div>
              ) : (
                paginatedRows.map((row) => {
                  const id = String(row.id);
                  const productName = getProductName(row);
                  const stock = getStock(row);
                  const status = getStatus(stock);

                  return (
                    <div
                      className="inventory-table-row"
                      key={id}
                    >
                      {/* CHECKBOX */}
                      <div>
                        <input
                          type="checkbox"
                          checked={selected.has(id)}
                          onChange={() => toggleRow(id)}
                          aria-label={`Select ${productName} ${String(
                            row.weight
                          )}`}
                        />
                      </div>

                      {/* PRODUCT */}
                      <div className="inventory-product-cell">
                        <strong>{productName}</strong>
                      </div>

                      {/* VARIANT */}
                      <div className="inventory-variant-cell">
                        {String(row.weight ?? "—")}
                      </div>

                      {/* PRICE */}
                      <div className="inventory-price-cell">
                        ₹{String(row.price ?? "0")}
                      </div>

                      {/* CURRENT STOCK */}
                      <div
                        className={`inventory-current-cell ${
                          stock === 0
                            ? "stock-zero"
                            : stock !== null && stock <= 5
                              ? "stock-low"
                              : ""
                        }`}
                      >
                        {stock === null ? "—" : stock}
                      </div>

                      {/* NEW STOCK */}
                      <div className="inventory-new-stock">
                        <input
                          type="number"
                          min="0"
                          step="1"
                          name={`stock_${id}`}
                          value={stockValues[id] ?? ""}
                          onChange={(event) =>
                            updateStock(id, event.target.value)
                          }
                          aria-label={`New stock for ${productName} ${String(
                            row.weight
                          )}`}
                        />
                      </div>

                      {/* STATUS */}
                      <div>
                        <span
                          className={`inventory-status-pill ${status.className}`}
                        >
                          <i />
                          {status.label}
                        </span>
                      </div>

                      {/* ROW ACTION */}
                      <div className="inventory-row-action">
                        <button
                          type="button"
                          className="inventory-trash"
                          title="Remove variant"
                          disabled
                        >
                          ♧
                        </button>
                      </div>

                      {/* HIDDEN ID */}
                      <input
                        type="hidden"
                        name="variant_id"
                        value={id}
                      />
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* BULK BAR */}
        <div className="inventory-bulk-bar">
          <label className="inventory-select-all">
            <input
              type="checkbox"
              checked={
                allVisibleSelected && filteredRows.length > 0
              }
              onChange={toggleAllVisible}
            />

            <strong>
              Select all
              {selectedCount > 0
                ? ` (${selectedCount})`
                : ` (${rows.length})`}
            </strong>
          </label>

          <div className="inventory-bulk-controls">
            <span>With selected:</span>

            <button
              type="button"
              className="inventory-bulk-label"
              onClick={applyBulkStock}
              disabled={!selectedCount}
            >
              ✓ &nbsp; Set stock to
            </button>

            <input
              type="number"
              min="0"
              step="1"
              placeholder="0"
              className="inventory-bulk-input"
              value={bulkStock}
              onChange={(event) =>
                setBulkStock(event.target.value)
              }
              disabled={!selectedCount}
            />

            <button
              type="button"
              className="inventory-apply"
              onClick={applyBulkStock}
              disabled={!selectedCount}
            >
              Apply
            </button>

            <button
              type="button"
              className="inventory-clear"
              onClick={clearSelectedStock}
              disabled={!selectedCount}
            >
              × &nbsp; Clear stock
            </button>
          </div>

          <div className="inventory-save-area">
            <span>
              {selectedCount > 0
                ? `${selectedCount} variants selected`
                : `${rows.length} variants ready to update`}
            </span>

            <button
              type="submit"
              className="inventory-save-all"
            >
              ✓ &nbsp; Save all changes
            </button>
          </div>
        </div>
      </form>

       {/* PAGINATION */}
            {filteredRows.length > 0 && (
              <div className="inventory-pagination">
                <Pagination
                  currentPage={safeCurrentPage}
                  totalPages={totalPages}
                  totalItems={filteredRows.length}
                  itemsPerPage={ITEMS_PER_PAGE}
                  itemLabel="variants"
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
    </section>
  );
}
