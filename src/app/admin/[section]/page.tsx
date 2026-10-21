import { AdminShell } from "@/components/admin/shell";

import { requireAdmin } from "@/lib/admin/auth";
import {
  InventoryManager,
  type InventoryRow,
} from "@/app/admin/InventoryManager";
import ProductsManager, {
  type ProductRow,
  type CategoryRow,
  type ProductVariant,
} from "@/app/admin/ProductsManager";
import {
  deleteCategory,
  deleteCoupon,
  deleteCustomer,
  deleteProduct,
  deleteSiteSetting,
  saveCategory,
  saveCoupon,
  saveProduct,
  saveSiteSetting,
  setInventoryStock,
  saveAllInventoryStock,
  updateOrderStatus,
} from "@/app/admin/actions";

import { notFound } from "next/navigation";
import CustomersPage from "../CustomersPage";
import OrdersSection from "../OrdersSection";

type Section = {
  title: string;
  table: string;
  select: string;
  note: string;
};

const sections: Record<string, Section> = {
  products: {
    title: "Products",
    table: "products",
    select:
      "id,name,slug,is_active,is_featured,image_url,category_id,category:categories(name)",
    note: "Product edits and variant pricing are saved with the authenticated admin session. Inventory changes use an atomic stock adjustment.",
  },
  product_variants: {
    title: "Product Variants",
    table: "product_variants",
    select: "id,product_id,weight,price,sku,stock_quantity,is_active",
    note: "Variant pricing and stock quantities are managed per product size.",
  },
  
  categories: {
    title: "Categories",
    table: "categories",
    select: "id,name,slug,created_at",
    note: "Category changes use the authenticated administrator session and database RLS.",
  },

 orders: {
  title: "Orders",
  table: "orders",
  select:
    "id,order_number,customer_id,address_id,status,payment_status,shipping_status,subtotal,discount,shipping,total,created_at",
  note: "Payment and refund status is provider-controlled. This form updates operational and shipping status only.",
},

customers: {
  title: "Customers",
  table: "customers",
  select: "id,full_name,phone,email,created_at",
  note: "Customer personal data is visible only after administrator RLS rules are configured.",
},

  inventory: {
    title: "Inventory",
    table: "product_variants",
    select: "id,weight,sku,stock_quantity,price,product:products(name)",
    note: "Every stock adjustment locks the variant row and records an inventory movement.",
  },

  coupons: {
    title: "Coupons",
    table: "coupons",
    select: "id,code,discount_type,discount_value,active,expires_at",
    note: "Coupon CRUD is available; checkout coupon redemption is not yet enabled.",
  },

  settings: {
    title: "Settings",
    table: "site_settings",
    select: "key,value",
    note: "Settings are stored as JSON values and are readable only to administrator sessions.",
  },
};

function fmt(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  if (typeof value === "boolean") {
    return value ? "Active" : "Hidden";
  }

  return String(value);
}

function dateTimeLocal(value: unknown) {
  if (typeof value !== "string") return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

export default async function AdminSectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{
    notice?: string;
    image?: string;
  }>;
}) {
  const { section } = await params;

  const { notice, image } = await searchParams;

  const config = sections[section];

  if (!config) {
    notFound();
  }

  const { client } = await requireAdmin();

  const { data, error } = await client
    .from(config.table)
    .select(config.select)
    .limit(100);

  const rows = (data ?? []) as unknown as Record<string, unknown>[];
  const inventoryRows = rows as unknown as InventoryRow[];
  type CustomerOrderRow = {
  id: string;
  customer_id: string | null;
  created_at: string;
  total: number | string | null;
};

const { data: customerOrderData, error: customerOrderError } =
  section === "customers"
    ? await client
        .from("orders")
        .select("id,customer_id,created_at,total")
        .order("created_at", { ascending: false })
        .limit(1000)
    : { data: [] as CustomerOrderRow[], error: null };

const orderRows: CustomerOrderRow[] =
  (customerOrderData ?? []) as CustomerOrderRow[];
  /*
   * Product categories
   */
  const { data: categoryRows } =
    section === "products"
      ? await client.from("categories").select("id,name").order("name")
      : {
          data: [] as {
            id: string;
            name: string;
          }[],
        };

  /*
   * Product variants
   */
  const { data: variantRows } =
    section === "products"
      ? await client
          .from("product_variants")
          .select("id,product_id,weight,price,sku,stock_quantity,is_active")
          .order("weight")
      : {
          data: [] as {
            id: string;
            product_id: string;
            weight: string;
            price: number;
            sku: string | null;
            stock_quantity: number | null;
            is_active: boolean;
          }[],
        };

  const byProduct = new Map<string, typeof variantRows>();

  for (const row of variantRows ?? []) {
    const found = byProduct.get(row.product_id) ?? [];

    found.push(row);

    byProduct.set(row.product_id, found);
  }

  /*
   * Orders
   */
  const orderIds = rows.map((row) => String(row.id));

  const customerIds = rows
    .map((row) => String(row.customer_id ?? ""))
    .filter(Boolean);

  const addressIds = rows
    .map((row) => String(row.address_id ?? ""))
    .filter(Boolean);

  const [
    { data: orderItems },
    { data: orderCustomers },
    { data: orderAddresses },
  ] =
    section === "orders"
      ? await Promise.all([
          client
            .from("order_items")
            .select(
              "id,order_id,product_name,weight,quantity,unit_price,line_total",
            )
            .in("order_id", orderIds),

          client
            .from("customers")
            .select("id,full_name,phone,email")
            .in("id", customerIds),

          client
            .from("addresses")
            .select("id,line1,line2,area,city,state,pincode")
            .in("id", addressIds),
        ])
      : [
          {
            data: [] as {
              id: string;
              order_id: string;
              product_name: string;
              weight: string;
              quantity: number;
              unit_price: number;
              line_total: number;
            }[],
          },
          {
            data: [] as {
              id: string;
              full_name: string;
              phone: string;
              email: string | null;
            }[],
          },
          {
            data: [] as {
              id: string;
              line1: string;
              line2: string | null;
              area: string | null;
              city: string;
              state: string;
              pincode: string;
            }[],
          },
        ];

  const customerById = new Map(
    (orderCustomers ?? []).map((customer) => [customer.id, customer]),
  );

  const addressById = new Map(
    (orderAddresses ?? []).map((address) => [address.id, address]),
  );

const itemsByOrder = new Map<
  string,
  {
    id: string | number;
    order_id: string | number;
    product_name: string;
    weight: string;
    quantity: number;
    unit_price: number;
    line_total: number;
  }[]
>();

for (const item of orderItems ?? []) {
  const orderId = String(item.order_id);
  const existing = itemsByOrder.get(orderId) ?? [];

  existing.push({
    ...item,
    id: item.id,
    order_id: item.order_id,
    product_name: String(item.product_name ?? ""),
    weight: String(item.weight ?? ""),
    quantity: Number(item.quantity ?? 0),
    unit_price: Number(item.unit_price ?? 0),
    line_total: Number(item.line_total ?? 0),
  });

  itemsByOrder.set(orderId, existing);
}

  return (
    <AdminShell>
      <main className="admin-content">
        <p className="admin-kicker">Store operations</p>

        <h1>{config.title}</h1>

        <p className="admin-subtitle">
          Review live records. Results are fetched with the signed-in
          administrator session.
        </p>

        {/* =====================================================
            PRODUCTS
        ====================================================== */}

        {section === "products" && (
          <ProductsManager
            rows={rows as unknown as ProductRow[]}
            categoryRows={categoryRows ?? []}
            byProduct={byProduct as Map<string, ProductVariant[]>}
            error={Boolean(error)}
            image={image}
            saveProduct={saveProduct}
            deleteProduct={deleteProduct}
          />
        )}

        {/* =====================================================
            CATEGORIES
        ====================================================== */}

        {section === "categories" && (
          <section className="admin-panel">
            <h2>Add category</h2>

            <form action={saveCategory} className="admin-form">
              <label>
                Name
                <input name="name" required />
              </label>

              <label>
                Slug
                <input name="slug" placeholder="Generated from name if blank" />
              </label>

              <button className="admin-button">Save category</button>
            </form>

            <h2 style={{ marginTop: 24 }}>Existing categories</h2>

            {rows.map((row) => (
              <form
                action={saveCategory}
                className="admin-form admin-inline"
                key={String(row.id)}
              >
                <input type="hidden" name="id" value={String(row.id)} />
                <input type="hidden" name="delete_id" value={String(row.id)} />
                <label>
                  Name
                  <input name="name" defaultValue={String(row.name)} />
                </label>

                <label>
                  Slug
                  <input name="slug" defaultValue={String(row.slug)} />
                </label>

                <div className="admin-actions">
                  <button className="admin-button">Update</button>

                  <button
                    type="submit"
                    formAction={deleteCategory}
                    className="admin-delete-button"
                  >
                    Delete
                  </button>
                </div>
              </form>
            ))}
          </section>
        )}

        {/* =====================================================
            ORDERS
        ====================================================== */}

{section === "orders" && (
  <OrdersSection
    rows={rows}
    customerById={customerById}
    addressById={addressById}
    itemsByOrder={itemsByOrder}
    error={error}
    updateOrderStatus={updateOrderStatus}
  />
)}

        {/* =====================================================
            CUSTOMERS
        ====================================================== */}

{section === "customers" && (
  <CustomersPage
    rows={rows}
    orders={orderRows}
    error={Boolean(error || customerOrderError)}
    deleteCustomer={deleteCustomer}
  />
)}

        {/* =====================================================
            INVENTORY
        ====================================================== */}
        {section === "inventory" && (
          <InventoryManager
            rows={inventoryRows}
            saveAllInventoryStock={saveAllInventoryStock}
          />
        )}

        {/* =====================================================
            COUPONS
        ====================================================== */}

        {section === "coupons" && (
          <section className="admin-panel">
            <h2>Add coupon</h2>

            <form action={saveCoupon} className="admin-form">
              <label>
                Code
                <input name="code" required />
              </label>

              <label>
                Discount type
                <select name="discount_type">
                  <option value="percent">Percent</option>

                  <option value="fixed">Fixed amount (₹)</option>
                </select>
              </label>

              <label>
                Discount value
                <input name="discount_value" type="number" min="1" required />
              </label>

              <label>
                Expires at (optional)
                <input name="expires_at" type="datetime-local" />
              </label>

              <label>
                <span>
                  <input type="checkbox" name="active" defaultChecked /> Active
                </span>
              </label>

              <button className="admin-button">Create coupon</button>
            </form>

            <h2 style={{ marginTop: 24 }}>Existing coupons</h2>

            {rows.map((row) => (
              <form
                action={saveCoupon}
                className="admin-form admin-inline"
                key={String(row.id)}
              >
                <input type="hidden" name="id" value={String(row.id)} />

                <label>
                  Code
                  <input name="code" defaultValue={String(row.code)} />
                </label>

                <label>
                  Type
                  <select
                    name="discount_type"
                    defaultValue={String(row.discount_type)}
                  >
                    <option value="percent">Percent</option>

                    <option value="fixed">Fixed amount</option>
                  </select>
                </label>

                <label>
                  Value
                  <input
                    name="discount_value"
                    type="number"
                    defaultValue={String(row.discount_value)}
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

                <label>
                  <span>
                    <input
                      type="checkbox"
                      name="active"
                      defaultChecked={Boolean(row.active)}
                    />{" "}
                    Active
                  </span>
                </label>

                <div className="admin-actions">
                  <button className="admin-button">Update</button>

                  <button
                    type="submit"
                    formAction={deleteCoupon}
                    name="delete_id"
                    value={String(row.id)}
                    className="admin-delete-button"
                  >
                    Delete
                  </button>
                </div>
              </form>
            ))}
          </section>
        )}

        {/* =====================================================
            SETTINGS
        ====================================================== */}

        {section === "settings" && (
          <section className="admin-panel">
            <h2>Save a site setting</h2>

            <form action={saveSiteSetting} className="admin-form">
              <label>
                Key
                <input name="key" placeholder="support_email" required />
              </label>

              <label>
                Value
                <input name="value" placeholder="Text or JSON" required />
              </label>

              <button className="admin-button">Save setting</button>
            </form>

            <h2 style={{ marginTop: 24 }}>Edit existing settings</h2>

            {rows.map((row) => (
              <form
                action={saveSiteSetting}
                className="admin-form admin-inline"
                key={String(row.key)}
              >
                <label>
                  Key
                  <input name="key" defaultValue={String(row.key)} readOnly />
                </label>

                <label>
                  Value
                  <input
                    name="value"
                    defaultValue={
                      typeof row.value === "string"
                        ? row.value
                        : JSON.stringify(row.value)
                    }
                    required
                  />
                </label>

                <div className="admin-actions">
                  <button className="admin-button">Update setting</button>

                  <button
                    type="submit"
                    formAction={deleteSiteSetting}
                    name="delete_key"
                    value={String(row.key)}
                    className="admin-delete-button"
                  >
                    Delete
                  </button>
                </div>
              </form>
            ))}
          </section>
        )}

        {/* =====================================================
            NOTICE
        ====================================================== */}

        {notice && (
          <p className="admin-note" role="status">
            {notice}
          </p>
        )}

        {/* =====================================================
            SECTION NOTE
        ====================================================== */}

        <p className="admin-note">{config.note}</p>
      </main>
    </AdminShell>
  );
}
