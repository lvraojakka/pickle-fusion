"use client";

import { Fragment, useEffect, useState } from "react";
import Pagination from "./Pagination";
import { SubmitButton } from "@/components/admin/submit-button";
type CouponRow = {
  id: string;
  code: string;
  discount_type: string;
  discount_value: number | string;
  expires_at: string | null;
  active: boolean;
  created_at?: string | null;
  updated_at?: string | null;
};

type CouponAction = (formData: FormData) => void | Promise<void>;

type CouponsSectionProps = {
  rows: CouponRow[];
  saveCoupon: CouponAction;
  deleteCoupon: CouponAction;
};

const ITEMS_PER_PAGE = 5;

function dateTimeLocal(value: string | null): string {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);

  return localDate.toISOString().slice(0, 16);
}

function displayExpiry(value: string | null): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function CouponsSection({
  rows,
  saveCoupon,
  deleteCoupon,
}: CouponsSectionProps) {
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [rows]);

  const sortedRows = [...rows].sort((a, b) => {
    const dateA = new Date(a.updated_at || a.created_at || 0).getTime();

    const dateB = new Date(b.updated_at || b.created_at || 0).getTime();

    return dateB - dateA;
  });

  const totalPages = Math.ceil(sortedRows.length / ITEMS_PER_PAGE);

  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));

  const paginatedRows = sortedRows.slice(
    (safeCurrentPage - 1) * ITEMS_PER_PAGE,
    safeCurrentPage * ITEMS_PER_PAGE,
  );

  return (
    <section className="admin-coupons">
      {/* Add New Coupon */}
      <div className="admin-category-card admin-coupon-add-card">
        <div className="admin-category-card-header">
          <div>
            <h3>Add New Coupon</h3>
          </div>
        </div>

        <form action={saveCoupon} className="admin-coupon-add-form">
          <label>
            <span>
              Code <b>*</b>
            </span>
            <input name="code" required placeholder="e.g. SAVE10" />
          </label>

          <label>
            <span>Discount type</span>
            <select name="discount_type" defaultValue="percent">
              <option value="percent">Percent</option>
              <option value="fixed">Fixed amount (₹)</option>
            </select>
          </label>

          <label>
            <span>
              Discount value <b>*</b>
            </span>
            <input
              name="discount_value"
              type="number"
              min="1"
              required
              placeholder="e.g. 10"
            />
          </label>

          <label>
            <span>
              Expires at <small>(optional)</small>
            </span>
            <input name="expires_at" type="datetime-local" />
          </label>

          <label className="admin-coupon-active">
            <span>
              <input type="checkbox" name="active" defaultChecked />
              Active
            </span>
          </label>

          <div className="admin-coupon-create-action">
            <SubmitButton action="create" className="admin-category-save">
              Create Coupon
            </SubmitButton>
          </div>
        </form>
      </div>

      {/* Existing Coupons */}
      <div className="admin-category-card admin-existing-card admin-coupon-existing-card">
        <div className="admin-existing-header">
          <h3>Existing Coupons</h3>

          <span className="admin-category-count">
            {sortedRows.length} Coupons
          </span>
        </div>

        <div className="admin-category-table-wrap">
          <table className="admin-category-table admin-coupon-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Code</th>
                <th>Type</th>
                <th>Value</th>
                <th>Expires at</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {paginatedRows.map((row, index) => {
                const editId = `coupon-edit-${row.id}`;

                return (
                  <Fragment key={row.id}>
                    {/* Normal Row */}
                    <tr>
                      <td className="admin-category-index">
                        {(safeCurrentPage - 1) * ITEMS_PER_PAGE + index + 1}
                      </td>

                      <td className="admin-category-name">{row.code}</td>

                      <td>
                        {row.discount_type === "percent"
                          ? "Percent"
                          : "Fixed amount"}
                      </td>

                      <td>
                        {row.discount_type === "percent"
                          ? `${row.discount_value}%`
                          : `₹${row.discount_value}`}
                      </td>

                      <td>{displayExpiry(row.expires_at)}</td>

                      <td>
                        <span
                          className={`admin-coupon-status-badge ${
                            row.active ? "active" : "inactive"
                          }`}
                        >
                          {row.active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <div className="admin-category-row-actions">
                          <label
                            htmlFor={editId}
                            className="admin-category-update"
                          >
                            <span aria-hidden="true">✎</span>
                            Edit
                          </label>

                          <form action={deleteCoupon}>
                            <input
                              type="hidden"
                              name="id"
                              value={String(row.id)}
                            />

                            <SubmitButton
                              action="delete"
                              className="admin-category-delete"
                            >
                              Delete
                            </SubmitButton>
                          </form>
                        </div>
                      </td>
                    </tr>

                    {/* Inline Edit Row */}
                    <tr className="admin-category-edit-row">
                      <td colSpan={7}>
                        <input
                          type="checkbox"
                          id={editId}
                          className="admin-category-edit-toggle"
                          aria-label={`Edit ${row.code}`}
                        />

                        <div className="admin-category-edit-content">
                          <form
                            action={saveCoupon}
                            className="admin-category-inline-form admin-coupon-inline-form"
                          >
                            <input type="hidden" name="id" value={row.id} />

                            <label>
                              Code <b>*</b>
                              <input
                                name="code"
                                defaultValue={row.code}
                                required
                              />
                            </label>

                            <label>
                              Discount type
                              <select
                                name="discount_type"
                                defaultValue={row.discount_type}
                              >
                                <option value="percent">Percent</option>
                                <option value="fixed">Fixed amount</option>
                              </select>
                            </label>

                            <label>
                              Discount value <b>*</b>
                              <input
                                name="discount_value"
                                type="number"
                                min="1"
                                defaultValue={row.discount_value}
                                required
                              />
                            </label>

                            <label>
                              Expires at
                              <input
                                name="expires_at"
                                type="datetime-local"
                                defaultValue={dateTimeLocal(row.expires_at)}
                              />
                            </label>

                            <label className="admin-coupon-edit-active">
                              <span>
                                <input
                                  type="checkbox"
                                  name="active"
                                  defaultChecked={row.active}
                                />
                                Active
                              </span>
                            </label>

                            <div className="admin-category-edit-actions">
                              <SubmitButton
                                action="update"
                                className="admin-category-save-changes"
                              >
                                Save changes
                              </SubmitButton>
                               

                              <label
                                htmlFor={editId}
                                className="admin-category-cancel"
                              >
                                Cancel
                              </label>
                            </div>
                          </form>
                        </div>
                      </td>
                    </tr>
                  </Fragment>
                );
              })}

              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="admin-category-empty">
                    No coupons found. Create your first coupon above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={safeCurrentPage}
          totalPages={totalPages}
          totalItems={sortedRows.length}
          itemsPerPage={ITEMS_PER_PAGE}
          itemLabel="coupons"
          onPageChange={setCurrentPage}
        />
      </div>
    </section>
  );
}
