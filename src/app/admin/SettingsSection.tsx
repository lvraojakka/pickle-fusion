
"use client";

import { Fragment, useEffect, useState } from "react";
import Pagination from "./Pagination";

type SettingRow = {
  key: string;
  value: unknown;
  updated_at: string;
};

type SettingAction = (
  formData: FormData
) => void | Promise<void>;

type SettingsSectionProps = {
  rows: SettingRow[];
  saveSiteSetting: SettingAction;
  deleteSiteSetting: SettingAction;
};

const ITEMS_PER_PAGE = 5;

const descriptions: Record<string, string> = {
  support_email: "Customer support email address.",
  support_phone: "Customer support phone number.",
  whatsapp_number: "WhatsApp contact number for customers.",
  free_shipping_minimum: "Minimum order amount for free shipping.",
  announcement_bar: "Message displayed at the top of your website.",
  instagram_url: "Your store's Instagram profile link.",
  facebook_url: "Your store's Facebook page link.",
};

function settingValue(value: unknown): string {
  if (typeof value === "string") return value;

  if (value === null || value === undefined) return "";

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

export default function SettingsSection({
  rows,
  saveSiteSetting,
  deleteSiteSetting,
}: SettingsSectionProps) {
  const [currentPage, setCurrentPage] = useState(1);

useEffect(() => {
  setCurrentPage(1);
}, [rows]);

const sortedRows = [...rows].sort(
  (a, b) =>
    new Date(b.updated_at).getTime() -
    new Date(a.updated_at).getTime()
);

const totalPages = Math.ceil(sortedRows.length / ITEMS_PER_PAGE);

const safeCurrentPage = Math.min(
  currentPage,
  Math.max(totalPages, 1)
);

const paginatedRows = sortedRows.slice(
  (safeCurrentPage - 1) * ITEMS_PER_PAGE,
  safeCurrentPage * ITEMS_PER_PAGE
);
  return (
    <section className="admin-categories">

      {/* Add New Setting */}
      <div className="admin-category-card">
        <div className="admin-category-card-header">
          <div>
            <h3>Add New Setting</h3>
            <p>
              Add a new configuration key and its value.
            </p>
          </div>
        </div>

        <form
          action={saveSiteSetting}
          className="admin-category-add-form"
        >
          <label>
            <span>Key <b>*</b></span>
            <input
              name="key"
              required
              placeholder="e.g., support_email"
            />
          </label>

          <label>
            <span>Value <b>*</b></span>
            <input
              name="value"
              required
              placeholder="Enter setting value"
            />
          </label>

          <button
            type="submit"
            className="admin-category-save"
          >
            Save Setting
          </button>
        </form>
      </div>

      {/* Existing Settings */}
      <div className="admin-category-card admin-existing-card">
        <div className="admin-existing-header">
          <h3>Existing Settings</h3>

          <span className="admin-category-count">
            {rows.length} Settings
          </span>
        </div>

        <div className="admin-category-table-wrap">
          <table className="admin-category-table admin-settings-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Key</th>
                <th>Description</th>
                <th>Value</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {paginatedRows.map((row, index) => {
                const key = row.key;
                const value = settingValue(row.value);
                const editId = `setting-edit-${safeCurrentPage}-${index}`;

                return (
                  <Fragment key={key}>
                    {/* Display Row */}
                    <tr>
                      <td className="admin-category-index">
                        {(safeCurrentPage - 1) *
                          ITEMS_PER_PAGE +
                          index +
                          1}
                      </td>

                      <td>
                        <span className="admin-category-slug">
                          {key}
                        </span>
                      </td>

                      <td className="admin-settings-description">
                        {descriptions[key] ||
                          "Custom website configuration value."}
                      </td>

                      <td className="admin-settings-value">
                        {value || "—"}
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

                          <form action={deleteSiteSetting}>
                            <button
                              type="submit"
                              name="key"
                              value={key}
                              className="admin-category-delete"
                            >
                              Delete
                            </button>
                          </form>
                        </div>
                      </td>
                    </tr>

                    {/* Inline Edit Row */}
                    <tr className="admin-category-edit-row">
                      <td colSpan={5}>
                        <input
                          type="checkbox"
                          id={editId}
                          className="admin-category-edit-toggle"
                          aria-label={`Edit ${key}`}
                        />

                        <div className="admin-category-edit-content">
                          <form
                            action={saveSiteSetting}
                            className="admin-category-inline-form"
                          >
                            <input
                              type="hidden"
                              name="key"
                              value={key}
                            />

                            <label>
                              Value
                              <input
                                name="value"
                                defaultValue={value}
                                required
                              />
                            </label>

                            <div className="admin-category-edit-actions">
                              <button
                                type="submit"
                                className="admin-category-save-changes"
                              >
                                ✓ Save changes
                              </button>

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
                  <td
                    colSpan={5}
                    className="admin-category-empty"
                  >
                    No settings found. Add your first setting above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={safeCurrentPage}
          totalPages={totalPages}
          totalItems={rows.length}
          itemsPerPage={ITEMS_PER_PAGE}
          itemLabel="settings"
          onPageChange={setCurrentPage}
        />
      </div>
    </section>
  );
}
