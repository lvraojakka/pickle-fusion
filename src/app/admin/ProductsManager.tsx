"use client";
import React from "react";
import { useState } from "react";
export type CategoryRow = {
  id: string | number;
  name: string;
};

export type ProductRow = {
  id: string | number;
  name: string;
  slug: string;
  category_id: string | number;
  image_url?: string | null;
  is_active?: boolean;
  is_featured?: boolean;
};

export type ProductVariant = {
  id?: string | number;
  product_id?: string | number;
  weight: string;
  price?: number | null;
  sku?: string | null;
  stock_quantity?: number | null;
};

type ProductsManagerProps = {
  rows: ProductRow[];
  categoryRows: CategoryRow[];
  byProduct: Map<string, ProductVariant[]>;
  error?: boolean;
  image?: string | null;
  saveProduct: (formData: FormData) => Promise<void>;
  deleteProduct: (formData: FormData) => Promise<void>;
};

const WEIGHTS = ["250g", "500g", "1kg"] as const;

export default function ProductsManager({
  rows,
  categoryRows,
  byProduct,
  error,
  image,
  saveProduct,
  deleteProduct,
}: ProductsManagerProps) {
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const filteredRows = rows.filter((row) => {
    const searchText = search.trim().toLowerCase();

    const matchesSearch =
      !searchText ||
      row.name.toLowerCase().includes(searchText) ||
      row.slug.toLowerCase().includes(searchText);

    const matchesCategory =
      !categoryFilter || String(row.category_id) === categoryFilter;

    const matchesStatus =
      !statusFilter ||
      (statusFilter === "active" && row.is_active !== false) ||
      (statusFilter === "inactive" && row.is_active === false);

    return matchesSearch && matchesCategory && matchesStatus;
  });
  return (
    <div className="pf-products-page">
      <div className="pf-products-header">
        <div className="pf-products-header-spacer" />

        <details className="pf-add-product">
          <summary className="pf-add-product-button">
            <span>+</span>
            Add Product
          </summary>

          <div className="pf-panel-overlay">
            <div className="pf-product-panel pf-add-panel">
              <div className="pf-panel-header">
                <div>
                  <h2>Add Product</h2>
                  <p>Create a new product for your store</p>
                </div>

                <button
                  type="button"
                  className="pf-panel-close"
                  aria-label="Close"
                  onClick={(event) => {
                    const details = event.currentTarget.closest("details");

                    if (details) {
                      details.removeAttribute("open");
                    }
                  }}
                >
                  ×
                </button>
              </div>

              <div className="pf-form-top">
                <div className="pf-upload-column">
                  <div className="pf-image-upload-form">
                    {imagePreview && (
                      <div className="pf-image-preview">
                        <img src={imagePreview} alt="Product preview" />
                      </div>
                    )}

                    <label className="pf-upload-box">
                      <span className="pf-upload-icon">↥</span>

                      <strong>Upload Product Image</strong>

                      <small>JPG, PNG or WebP (up to 5MB)</small>

                      <input
                        type="file"
                        name="image"
                        accept="image/jpeg,image/png,image/webp"
                        form="create-product-form"
                        onChange={(event) => {
                          const file = event.target.files?.[0] ?? null;

                          setSelectedImage(file);

                          if (file) {
                            setImagePreview(URL.createObjectURL(file));
                          } else {
                            setImagePreview(null);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="pf-basic-fields">
                  <label>
                    <span>
                      Product Name <em>*</em>
                    </span>

                    <input
                      name="name"
                      required
                      minLength={2}
                      placeholder="e.g. Chicken Boneless"
                      form="create-product-form"
                    />
                  </label>

                  <label>
                    <span>Slug</span>

                    <input
                      name="slug"
                      placeholder="Generated from name if blank"
                      form="create-product-form"
                    />
                  </label>

                  <label>
                    <span>
                      Category <em>*</em>
                    </span>

                    <select
                      name="category_id"
                      defaultValue=""
                      required
                      form="create-product-form"
                    >
                      <option value="">Choose a category</option>

                      {categoryRows.map((category) => (
                        <option
                          key={String(category.id)}
                          value={String(category.id)}
                        >
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    <input
                      type="url"
                      name="image_url"
                      defaultValue={image ?? ""}
                      form="create-product-form"
                      className="pf-image-url-input-hidden"
                    />
                  </label>
                </div>
              </div>

              <form
                id="create-product-form"
                action={saveProduct}
                className="pf-product-form"
              >
                <div className="pf-section-title">Variants</div>

                <div className="pf-variant-table">
                  <div className="pf-variant-head">
                    <span>Weight</span>
                    <span>Price (₹)</span>
                    <span>SKU</span>
                    <span>Stock</span>
                  </div>

                  {WEIGHTS.map((weight) => (
                    <div className="pf-variant-row" key={weight}>
                      <strong>{weight}</strong>

                      <input
                        name={`${weight}_price`}
                        type="number"
                        min="1"
                        placeholder="Enter price"
                      />

                      <input name={`${weight}_sku`} placeholder="Enter SKU" />

                      <input
                        name={`${weight}_stock`}
                        type="number"
                        min="0"
                        placeholder="Stock"
                      />
                    </div>
                  ))}
                </div>

                <div className="pf-product-options">
                  <label>
                    <input type="checkbox" name="is_active" defaultChecked />

                    <span>Active</span>
                  </label>

                  <label>
                    <input type="checkbox" name="is_featured" />

                    <span>Feature on homepage</span>
                  </label>
                </div>

                <div className="pf-panel-actions">
                  <button
                    type="button"
                    className="pf-btn pf-btn-cancel"
                    onClick={(event) => {
                      const details = event.currentTarget.closest("details");

                      if (details) {
                        details.removeAttribute("open");
                      }
                    }}
                  >
                    Cancel
                  </button>

                  <button type="submit" className="pf-primary-button">
                    Create Product
                  </button>
                </div>
              </form>
            </div>
          </div>
        </details>
      </div>

      <div className="pf-products-toolbar">
        <div className="pf-search-box">
          <span>⌕</span>

          <input
            type="search"
            placeholder="Search products..."
            aria-label="Search products"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
            }}
          />
        </div>

        <select
          className="pf-filter"
          value={categoryFilter}
          onChange={(event) => {
            setCategoryFilter(event.target.value);
          }}
        >
          <option value="">All Categories</option>

          {categoryRows.map((category) => (
            <option key={String(category.id)} value={String(category.id)}>
              {category.name}
            </option>
          ))}
        </select>

        <select
          className="pf-filter"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
          }}
        >
          <option value="">All Status</option>

          <option value="active">Active</option>

          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* =========================
          PRODUCT TABLE
      ========================== */}

      <section className="pf-products-card">
        <div className="pf-table-header">
          <span className="pf-check">
            <input type="checkbox" aria-label="Select all products" />
          </span>

          <span>Product</span>
          <span>Category</span>
          <span>Variants</span>
          <span>Stock</span>
          <span>Status</span>
          <span>Actions</span>
        </div>

        {error ? (
          <div className="pf-empty-state">
            <strong>Products could not be loaded.</strong>

            <span>
              Confirm the table exists and RLS permits administrator reads.
            </span>
          </div>
        ) : rows.length === 0 ? (
          <div className="pf-empty-state">
            <strong>No products available.</strong>

            <span>Create your first Pickle Fusion product.</span>
          </div>
        ) : (
          filteredRows.map((row) => {
            const variants = byProduct.get(String(row.id)) ?? [];

            const category = categoryRows.find(
              (item) => String(item.id) === String(row.category_id),
            );
            const totalStock = variants.reduce(
              (total, variant) =>
                total +
                (typeof variant.stock_quantity === "number"
                  ? variant.stock_quantity
                  : 0),
              0,
            );

            return (
              <details className="pf-product-item" key={String(row.id)}>
                {/* PRODUCT ROW */}

                <summary className="pf-product-row">
                  <span className="pf-check">
                    <input type="checkbox" aria-label={`Select ${row.name}`} />
                  </span>

                  {/* PRODUCT */}

                  <span className="pf-product-cell">
                    {row.image_url ? (
                      <img
                        src={String(row.image_url)}
                        alt=""
                        className="pf-product-image"
                      />
                    ) : (
                      <span className="pf-product-placeholder">PF</span>
                    )}

                    <span className="pf-product-info">
                      <strong>{row.name}</strong>

                      <small>
                        {category?.name
                          ? `${category.name} Pickle`
                          : "Traditional Recipe"}
                      </small>
                    </span>
                  </span>

                  {/* CATEGORY */}

                  <span>
                    <span className="pf-category-badge">
                      {category?.name ?? "Uncategorized"}
                    </span>
                  </span>

                  {/* VARIANTS */}

                  <span className="pf-variants">
                    {WEIGHTS.map((weight) => {
                      const variant = variants.find(
                        (item) => item.weight === weight,
                      );

                      if (!variant) {
                        return null;
                      }

                      return (
                        <span key={weight} className="pf-variant-chip">
                          {weight}
                        </span>
                      );
                    })}
                  </span>

                  {/* STOCK */}

                  <span className="pf-stock">{totalStock}</span>

                  {/* STATUS */}

                  <span>
                    <span
                      className={
                        row.is_active
                          ? "pf-status pf-active"
                          : "pf-status pf-inactive"
                      }
                    >
                      <i />

                      {row.is_active ? "Active" : "Inactive"}
                    </span>
                  </span>

                  {/* ACTIONS */}

                  <span className="pf-actions">
                    <span className="pf-icon-button" title="Edit product">
                      ✎
                    </span>

                    <span
                      className="pf-icon-button pf-delete-icon"
                      title="Delete product"
                    >
                      ♢
                    </span>
                  </span>
                </summary>

                {/* =========================
                    EDIT PRODUCT
                ========================== */}

                <div className="pf-edit-panel">

                  <div className="pf-edit-header">
                    <div>
                      <h3>Edit Product</h3>
                      <p>Update product details and inventory</p>
                    </div>

                    <button
                      type="button"
                      className="pf-panel-close"
                      aria-label="Close edit product"
                      onClick={(event) => {
                        const details = event.currentTarget.closest("details");

                        if (details) {
                          details.removeAttribute("open");
                        }
                      }}
                    >
                      ×
                    </button>
                  </div>

                  {/* =========================
      EDIT FORM
  ========================== */}

                  <form action={saveProduct} className="pf-edit-form">
                    <input type="hidden" name="id" value={String(row.id)} />

                    <input
                      type="hidden"
                      name="delete_id"
                      value={String(row.id)}
                    />

                    <div className="pf-edit-top">
                      {/* =========================
          IMAGE
      ========================== */}

                      <div className="pf-edit-image-column">
                        {/* MAIN IMAGE */}
                        {imagePreview ? (
                          <img
                            src={imagePreview}
                            alt="New product preview"
                            className="pf-edit-image"
                          />
                        ) : row.image_url ? (
                          <img
                            src={String(row.image_url)}
                            alt={row.name}
                            className="pf-edit-image"
                          />
                        ) : (
                          <div className="pf-edit-placeholder">PF</div>
                        )}

                        {/* CHANGE IMAGE */}
                        <label className="pf-change-image">
                          <span>↥</span>
                          Change Image
                          <input
                            type="file"
                            name="image"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={(event) => {
                              const file = event.target.files?.[0] ?? null;

                              setSelectedImage(file);

                              if (file) {
                                setImagePreview(URL.createObjectURL(file));
                              } else {
                                setImagePreview(null);
                              }
                            }}
                          />
                        </label>
                      </div>

                      {/* =========================
          FIELDS
      ========================== */}

                      <div className="pf-edit-fields">
                        <label>
                          <span>
                            Product Name <em>*</em>
                          </span>

                          <input
                            name="name"
                            defaultValue={String(row.name)}
                            required
                          />
                        </label>

                        <label>
                          <span>Slug</span>

                          <input
                            name="slug"
                            defaultValue={String(row.slug)}
                            required
                          />
                        </label>

                        <label>
                          <span>
                            Category <em>*</em>
                          </span>

                          <select
                            name="category_id"
                            defaultValue={String(row.category_id)}
                            required
                          >
                            {categoryRows.map((category) => (
                              <option
                                key={String(category.id)}
                                value={String(category.id)}
                              >
                                {category.name}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label>
                          <span>Product image URL</span>

                          <input
                            name="image_url"
                            type="url"
                            defaultValue={String(row.image_url ?? "")}
                            placeholder="https://..."
                          />
                        </label>
                      </div>
                    </div>

                    {/* =========================
        VARIANTS
    ========================== */}

                    <div className="pf-section-title">Variants</div>

                    <div className="pf-variant-table">
                      <div className="pf-variant-head">
                        <span>Weight</span>
                        <span>Price (₹)</span>
                        <span>SKU</span>
                        <span>Stock</span>
                      </div>

                      {WEIGHTS.map((weight) => {
                        const variant = variants.find(
                          (item) => item.weight === weight,
                        );

                        return (
                          <div className="pf-variant-row" key={weight}>
                            <strong>{weight}</strong>

                            <input
                              name={`${weight}_price`}
                              type="number"
                              min="1"
                              defaultValue={variant?.price ?? ""}
                            />

                            <input
                              name={`${weight}_sku`}
                              defaultValue={variant?.sku ?? ""}
                            />

                            <input
                              name={`${weight}_stock`}
                              type="number"
                              min="0"
                              defaultValue={variant?.stock_quantity ?? ""}
                            />
                          </div>
                        );
                      })}
                    </div>

                    {/* =========================
        OPTIONS
    ========================== */}

                    <div className="pf-product-options">
                      <label>
                        <input
                          type="checkbox"
                          name="is_active"
                          defaultChecked={Boolean(row.is_active)}
                        />

                        <span>Active</span>
                      </label>

                      <label>
                        <input
                          type="checkbox"
                          name="is_featured"
                          defaultChecked={Boolean(row.is_featured)}
                        />

                        <span>Feature on homepage</span>
                      </label>
                    </div>

                    {/* =========================
        ACTIONS
    ========================== */}

                    <div className="pf-edit-actions">
                      <button
                        type="submit"
                        formAction={deleteProduct}
                        className="pf-delete-button"
                      >
                        <span>♢</span>
                        Delete Product
                      </button>

                      <div className="pf-right-actions">
                        <button
                          type="button"
                          className="pf-secondary-button"
                          onClick={(event) => {
                            const details =
                              event.currentTarget.closest("details");

                            if (details) {
                              details.removeAttribute("open");
                            }
                          }}
                        >
                          Cancel
                        </button>

                        <button type="submit" className="pf-primary-button">
                          Save Changes
                        </button>
                      </div>
                    </div>
                  </form>
                </div>
              </details>
            );
          })
        )}
      </section>
    </div>
  );
}
