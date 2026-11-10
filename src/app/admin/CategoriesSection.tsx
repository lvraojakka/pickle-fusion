"use client";

import { Fragment, useEffect, useState } from "react";
import Pagination from "./Pagination";
import { SubmitButton } from "@/components/admin/submit-button";
type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
};

type CategoryAction = (formData: FormData) => void | Promise<void>;

type CategoriesSectionProps = {
  rows: CategoryRow[];
  saveCategory: CategoryAction;
  deleteCategory: CategoryAction;
};

const ITEMS_PER_PAGE = 5;

export default function CategoriesSection({
  rows,
  saveCategory,
  deleteCategory,
}: CategoriesSectionProps) {
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [rows]);

  const sortedRows = [...rows].sort(
    (a, b) =>
      new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
  );

  const totalPages = Math.ceil(sortedRows.length / ITEMS_PER_PAGE);

  const safeCurrentPage = Math.min(currentPage, Math.max(totalPages, 1));

  const paginatedRows = sortedRows.slice(
    (safeCurrentPage - 1) * ITEMS_PER_PAGE,
    safeCurrentPage * ITEMS_PER_PAGE,
  );
  return (
    <section className="admin-categories">
      {/* Add Category */}
      <div className="admin-category-card">
        <div className="admin-category-card-header">
          <div>
            <h3>Add Category</h3>
            <p>Create a new product category for your store.</p>
          </div>
        </div>

        <form action={saveCategory} className="admin-category-add-form">
          <label>
            <span>
              Name <b>*</b>
            </span>
            <input name="name" required placeholder="e.g., Mango Pickles" />
          </label>

          <label>
            <span>Slug</span>
            <input name="slug" placeholder="Generated from name if blank" />
          </label>

          <SubmitButton action="create" className="admin-category-save">
            Save Category
          </SubmitButton>
        </form>
      </div>

      {/* Existing Categories */}
      <div className="admin-category-card admin-existing-card">
        <div className="admin-existing-header">
          <h3>Existing Categories</h3>

          <span className="admin-category-count">{rows.length} Categories</span>
        </div>

        <div className="admin-category-table-wrap">
          <table className="admin-category-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Slug</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {paginatedRows.map((row, index) => {
                const editId = `category-edit-${row.id}`;

                return (
                  <Fragment key={row.id}>
                    {/* Normal display row */}
                    <tr>
                      <td className="admin-category-index">
                        {(safeCurrentPage - 1) * ITEMS_PER_PAGE + index + 1}
                      </td>

                      <td className="admin-category-name">{row.name}</td>

                      <td>
                        <span className="admin-category-slug">{row.slug}</span>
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

                          <form action={saveCategory}>
                            <input type="hidden" name="id" value={row.id} />
                            <input type="hidden" name="name" value={row.name} />
                            <input type="hidden" name="slug" value={row.slug} />
                          </form>
                          <form action={deleteCategory}>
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

                    {/* Inline edit row */}
                    <tr className="admin-category-edit-row">
                      <td colSpan={4}>
                        <input
                          type="checkbox"
                          id={editId}
                          className="admin-category-edit-toggle"
                          aria-label={`Edit ${row.name}`}
                        />

                        <div className="admin-category-edit-content">
                          <form
                            action={saveCategory}
                            className="admin-category-inline-form"
                          >
                            <input type="hidden" name="id" value={row.id} />

                            <label>
                              Name <b>*</b>
                              <input
                                name="name"
                                defaultValue={row.name}
                                required
                              />
                            </label>

                            <label>
                              Slug
                              <input
                                name="slug"
                                defaultValue={row.slug}
                                required
                              />
                            </label>

                            <div className="admin-category-edit-actions">
                              <SubmitButton
                                action="update"
                                className="admin-category-save-changes"
                              >
                                ✓ Save changes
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
                  <td colSpan={4} className="admin-category-empty">
                    No categories found. Add your first category above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <Pagination
          currentPage={safeCurrentPage}
          totalPages={totalPages}
          totalItems={rows.length}
          itemsPerPage={ITEMS_PER_PAGE}
          itemLabel="categories"
          onPageChange={setCurrentPage}
        />
      </div>
    </section>
  );
}
