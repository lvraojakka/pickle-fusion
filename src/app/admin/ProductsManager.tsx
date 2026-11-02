"use client";
import Image from "next/image";
import React from "react";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
export type CategoryRow = {
  id: string | number;
  name: string;
};

export type ProductRow = {
  id: string | number;
  name: string;
  slug: string;
  category_id: string | number;
  food_type: "veg" | "non_veg";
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

function syncPackPrices(event: React.ChangeEvent<HTMLInputElement>) {
  const form = event.currentTarget.form;
  if (!form) return;

  const rawPrice = event.currentTarget.value;
  const price500 = form.elements.namedItem(
    "500g_price",
  ) as HTMLInputElement | null;
  const price250 = form.elements.namedItem(
    "250g_price",
  ) as HTMLInputElement | null;

  if (!rawPrice.trim()) {
    if (price500) price500.value = "";
    if (price250) price250.value = "";
    return;
  }

  const price1kg = Number(rawPrice);
  if (!Number.isFinite(price1kg) || price1kg < 0) return;

  if (price500) price500.value = String(Math.round(price1kg / 2));
  if (price250) price250.value = String(Math.round(price1kg / 4));
}

function ProductSubmitButton({
  idleText,
  className = "pf-primary-button",
  formAction,
  actionKey,
  pendingAction,
  setPendingAction,
}: {
  idleText: string;
  pendingText: string;
  className?: string;
  formAction?: (formData: FormData) => void | Promise<void>;
  actionKey: string;
  pendingAction: string | null;
  setPendingAction: (action: string | null) => void;
}) {
  const { pending } = useFormStatus();
  const isPending = pending && pendingAction === actionKey;

  return (
    <button
      type="submit"
      formAction={formAction}
      className={className}
      disabled={pending}
      onClick={() => setPendingAction(actionKey)}
      aria-live="polite"
    >
      {isPending ? (
        <span className="pf-delete-spinner" aria-label="Deleting" />
      ) : (
        idleText
      )}
    </button>
  );
}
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
  const [imageError, setImageError] = useState("");
  const createImageInputRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const PRODUCTS_PER_PAGE = 5;

  useEffect(() => {
    setCurrentPage(1);
  }, [search, categoryFilter, statusFilter]);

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

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / PRODUCTS_PER_PAGE),
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedRows = filteredRows.slice(
    (safeCurrentPage - 1) * PRODUCTS_PER_PAGE,
    safeCurrentPage * PRODUCTS_PER_PAGE,
  );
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
                    setSelectedImage(null);
                    setImagePreview(null);
                    setImageError("");

                    if (createImageInputRef.current) {
                      createImageInputRef.current.value = "";
                    }
                    // Close modal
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
                    {imagePreview ? (
                      /* AFTER UPLOAD */
                      <div className="pf-image-uploaded">
                        <div className="pf-image-preview">
                          <button
                            type="button"
                            className="pf-remove-image"
                            onClick={() => {
                              setSelectedImage(null);
                              setImagePreview(null);

                              if (createImageInputRef.current) {
                                createImageInputRef.current.value = "";
                              }
                            }}
                            aria-label="Remove image"
                          >
                            ×
                          </button>

                          <Image
                            src={imagePreview}
                            alt="Product preview"
                            width={300}
                            height={300}
                            sizes="(max-width: 600px) 100vw, 300px"
                            style={{
                              width: "100%",
                              height: "100%",
                              objectFit: "contain",
                            }}
                          />
                        </div>

                        <label className="pf-change-upload">
                          <span>↥</span>
                          Change Image
                          <input
                            ref={createImageInputRef}
                            type="file"
                            name="image"
                            accept="image/jpeg,image/png,image/webp"
                            form="create-product-form"
                            onChange={(event) => {
                              const file = event.target.files?.[0] ?? null;

                              if (!file) return;

                              if (
                                ![
                                  "image/jpeg",
                                  "image/png",
                                  "image/webp",
                                ].includes(file.type)
                              ) {
                                setImageError(
                                  "Please upload JPG, PNG or WebP.",
                                );
                                return;
                              }

                              if (file.size > 5 * 1024 * 1024) {
                                setImageError("Image must be less than 5 MB.");
                                return;
                              }

                              setImageError("");
                              setSelectedImage(file);
                              setImagePreview(URL.createObjectURL(file));
                            }}
                          />
                        </label>

                        <small className="pf-upload-hint">
                          JPG, PNG or WebP · Max 5 MB
                        </small>
                      </div>
                    ) : (
                      /* BEFORE UPLOAD */
                      <label
                        className="pf-upload-box"
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={(event) => {
                          event.preventDefault();

                          const file = event.dataTransfer.files?.[0] ?? null;
                          if (!file) return;

                          if (
                            !["image/jpeg", "image/png", "image/webp"].includes(
                              file.type,
                            )
                          ) {
                            setImageError("Please upload JPG, PNG or WebP.");
                            return;
                          }

                          if (file.size > 5 * 1024 * 1024) {
                            setImageError("Image must be less than 5 MB.");
                            return;
                          }

                          setImageError("");
                          setSelectedImage(file);
                          setImagePreview(URL.createObjectURL(file));

                          if (createImageInputRef.current) {
                            createImageInputRef.current.files =
                              event.dataTransfer.files;
                          }
                        }}
                      >
                        <input
                          ref={createImageInputRef}
                          type="file"
                          name="image"
                          accept="image/jpeg,image/png,image/webp"
                          form="create-product-form"
                          onChange={(event) => {
                            const file = event.target.files?.[0] ?? null;
                            if (!file) return;

                            if (
                              ![
                                "image/jpeg",
                                "image/png",
                                "image/webp",
                              ].includes(file.type)
                            ) {
                              setImageError("Please upload JPG, PNG or WebP.");
                              return;
                            }

                            if (file.size > 5 * 1024 * 1024) {
                              setImageError("Image must be less than 5 MB.");
                              return;
                            }

                            setImageError("");
                            setSelectedImage(file);
                            setImagePreview(URL.createObjectURL(file));
                          }}
                        />

                        <span className="pf-upload-icon">↥</span>
                        <strong>Upload Product Image</strong>

                        <span className="pf-upload-description">
                          Drag and drop or <u>browse files</u>
                        </span>

                        <small>JPG, PNG or WebP · Max 5 MB</small>
                      </label>
                    )}

                    {imageError && (
                      <p className="pf-upload-error">{imageError}</p>
                    )}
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
                    <span>
                      Food Type <em>*</em>
                    </span>

                    <select
                      name="food_type"
                      defaultValue=""
                      required
                      form="create-product-form"
                    >
                      <option value="">Choose a food type</option>
                      <option value="veg">🟢 VEG — Vegetarian</option>
                      <option value="non_veg">
                        🔺 NON-VEG — Non-vegetarian
                      </option>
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
                        step="1"
                        placeholder="Enter price"
                        onChange={weight === "1kg" ? syncPackPrices : undefined}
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
                      setSelectedImage(null);
                      setImagePreview(null);
                      setImageError("");

                      if (createImageInputRef.current) {
                        createImageInputRef.current.value = "";
                      }
                      const details = event.currentTarget.closest("details");

                      if (details) {
                        details.removeAttribute("open");
                      }
                    }}
                  >
                    Cancel
                  </button>

                  <ProductSubmitButton
                    idleText="Create Product"
                    pendingText="Creating..."
                    actionKey="create"
                    pendingAction={pendingAction}
                    setPendingAction={setPendingAction}
                  />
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
          <span>Product</span>
          <span>Category</span>
          <span>Variants</span>
          <span>Food Type</span>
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
          paginatedRows.map((row) => {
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
                  {/* PRODUCT */}

                  <span className="pf-product-cell">
                    {row.image_url ? (
                      <Image
                        src={String(row.image_url)}
                        alt=""
                        width={48}
                        height={48}
                        sizes="48px"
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
                  {/* FOOD TYPE */}
                  <span
                    className={`pf-food-type-symbol ${
                      row.food_type === "veg"
                        ? "pf-symbol-veg"
                        : "pf-symbol-nonveg"
                    }`}
                    title={
                      row.food_type === "veg" ? "Vegetarian" : "Non-vegetarian"
                    }
                    aria-label={
                      row.food_type === "veg" ? "Vegetarian" : "Non-vegetarian"
                    }
                  >
                    <span />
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
                    <form action={deleteProduct}>
                      <input
                        type="hidden"
                        name="delete_id"
                        value={String(row.id)}
                      />

                      <ProductSubmitButton
                        formAction={deleteProduct}
                        className="pf-icon-button pf-delete-icon"
                        idleText="🗑"
                        pendingText=""
                        actionKey={`delete-${String(row.id)}`}
                        pendingAction={pendingAction}
                        setPendingAction={setPendingAction}
                      />
                    </form>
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

                  <form action={saveProduct} className="pf-edit-form">
                    <input type="hidden" name="id" value={String(row.id)} />

                    <input
                      type="hidden"
                      name="delete_id"
                      value={String(row.id)}
                    />

                    <div className="pf-edit-top">
                      <div className="pf-edit-image-column">
                        {/* MAIN IMAGE */}
                        {imagePreview ? (
                          <Image
                            src={imagePreview}
                            alt="New product preview"
                            width={300}
                            height={300}
                            sizes="300px"
                            className="pf-edit-image"
                          />
                        ) : row.image_url ? (
                          <Image
                            src={String(row.image_url)}
                            alt={row.name}
                            width={300}
                            height={300}
                            sizes="300px"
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
                          <span>
                            Food Type <em>*</em>
                          </span>

                          <select
                            name="food_type"
                            defaultValue={row.food_type ?? "non_veg"}
                            required
                          >
                            <option value="veg">🟢 VEG — Vegetarian</option>
                            <option value="non_veg">
                              🔺 NON-VEG — Non-vegetarian
                            </option>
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
                              step="1"
                              defaultValue={variant?.price ?? ""}
                              onChange={
                                weight === "1kg" ? syncPackPrices : undefined
                              }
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
                              readOnly
                            />
                          </div>
                        );
                      })}
                    </div>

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

                    <div className="pf-edit-actions">
                      <ProductSubmitButton
                        formAction={deleteProduct}
                        className="pf-delete-button"
                        idleText="♢ Delete Product"
                        pendingText="Deleting..."
                        actionKey="delete"
                        pendingAction={pendingAction}
                        setPendingAction={setPendingAction}
                      />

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

                        <ProductSubmitButton
                          idleText="Save Changes"
                          pendingText="Saving..."
                          actionKey="save"
                          pendingAction={pendingAction}
                          setPendingAction={setPendingAction}
                        />
                      </div>
                    </div>
                  </form>
                </div>
              </details>
            );
          })
        )}
      </section>
      {filteredRows.length > 0 && (
        <nav className="pf-pagination" aria-label="Product pages">
          <span className="pf-pagination-info">
            Showing {(safeCurrentPage - 1) * PRODUCTS_PER_PAGE + 1}
            {"–"}
            {Math.min(safeCurrentPage * PRODUCTS_PER_PAGE, filteredRows.length)}
            {" of "}
            {filteredRows.length} products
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
    </div>
  );
}
