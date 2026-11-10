import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  FileText,
  LayoutGrid,
  Package,
  ShoppingBag,
  Star,
  Users,
} from "lucide-react";
import { Bell } from "lucide-react";
import AdminThemeToggle from "../AdminThemeToggle";
import { requireAdmin } from "@/lib/admin/auth";
import SalesOverview from "@/components/admin/sales-overview";
import Image from "next/image";

type CategoryData = {
  id: string;
  name: string;
  count: number;
};

type SalesRow = {
  total: number;
  created_at: string;
};

type RecentOrderCustomer = {
  full_name: string | null;
};

type RecentOrderRow = {
  id: string;
  order_number: string | number;
  total: number | string | null;
  status: string | null;
  created_at: string;
  customers: RecentOrderCustomer | RecentOrderCustomer[] | null;
};

type StockProduct = {
  name: string;
  image_url: string | null;
  is_active: boolean;
};

type LowStockRow = {
  stock_quantity: number | string | null;
  products: StockProduct | StockProduct[] | null;
};

type StockAggregate = {
  name: string;
  image_url: string | null;
  stock: number;
  variants: number;
  minimum: number;
};

type BestSellerRow = {
  product_name: string | null;
  order_id: string;
  quantity: number | string | null;
  line_total: number | string | null;
};

type BestSellerAggregate = {
  name: string;
  units: number;
  revenue: number;
  orderIds: Set<string>;
};

const currency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

const formatDate = (date: string | null | undefined) => {
  if (!date) return "—";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
};

const formatOrderStatus = (status: string | null | undefined) =>
  (status || "PENDING").replaceAll("_", " ");

type AdminClient = Awaited<ReturnType<typeof requireAdmin>>["client"];

async function fetchAllPaidSales(client: AdminClient) {
  const allRows: SalesRow[] = [];
  const pageSize = 1000;
  let offset = 0;

  while (true) {
    const { data, error } = await client
      .from("orders")
      .select("total,created_at")
      .eq("payment_status", "PAID")
      .order("created_at", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      return { data: [] as SalesRow[], error };
    }

    const page = (data || []).map((row) => ({
      total: Number(row.total || 0),
      created_at: row.created_at,
    }));

    allRows.push(...page);

    if (page.length < pageSize) break;

    offset += pageSize;
  }

  return { data: allRows, error: null };
}

export default async function AdminDashboard() {
  const { client } = await requireAdmin();

  const [
    productsResult,
    categoriesResult,
    ordersResult,
    customersResult,
    categoryRowsResult,
    categoryProductsResult,
    recentOrdersResult,
    lowStockResult,
    bestSellersResult,
  ] = await Promise.all([
    // Dashboard totals
    client.from("products").select("id", { count: "exact", head: true }),

    client.from("categories").select("id", { count: "exact", head: true }),

    client.from("orders").select("id", { count: "exact", head: true }),

    client.from("customers").select("id", { count: "exact", head: true }),

    // Category distribution
    client.from("categories").select("id,name").order("name"),

    client.from("products").select("id,category_id"),

    // Latest orders
    client
      .from("orders")
      .select(
        "id,order_number,total,status,payment_status,created_at,customers(full_name)",
      )
      .order("created_at", { ascending: false })
      .limit(5),

    // Products with low variant stock
    client
      .from("product_variants")
      .select("stock_quantity,products!inner(name,image_url,is_active)")
      .eq("is_active", true)
      .eq("products.is_active", true)
      .not("stock_quantity", "is", null)
      .lte("stock_quantity", 10)
      .order("stock_quantity")
      .limit(30),

    // Best-selling products from paid orders
    client
      .from("order_items")
      .select(
        "order_id,product_name,quantity,line_total,orders!inner(payment_status)",
      )
      .eq("orders.payment_status", "PAID"),
  ]);

  const salesResult = await fetchAllPaidSales(client);
  const salesRows = salesResult.data;
  const productsCount = productsResult.count ?? 0;
  const categoriesCount = categoriesResult.count ?? 0;
  const ordersCount = ordersResult.count ?? 0;
  const customersCount = customersResult.count ?? 0;

  const unavailable = [
    productsResult,
    categoriesResult,
    ordersResult,
    customersResult,
  ].some((result) => result.error);

  // Category product counts
  const categoryRows = (categoryRowsResult.data || []) as {
    id: string;
    name: string;
  }[];

  const categoryProducts = (categoryProductsResult.data || []) as {
    id: string;
    category_id: string | null;
  }[];

  const categoryData: CategoryData[] = categoryRows.map((category) => ({
    id: category.id,
    name: category.name,
    count: categoryProducts.filter(
      (product) => product.category_id === category.id,
    ).length,
  }));

const categoryColors = [
  "#00ad3b",
  "#8bea35",
  "#7588e8",
  "#f2c94c",
  "#20b8a5",
  "#ed8b55",
  "#a879d8",
];

const categoriesWithProducts = categoryData.filter(
  (category) => category.count > 0,
);

const categoryTotal = categoriesWithProducts.reduce(
  (sum, category) => sum + category.count,
  0,
);

let currentAngle = 0;

const categoryGradient =
  categoryTotal > 0
    ? categoriesWithProducts
        .map((category, index) => {
          const start = currentAngle;
          currentAngle += (category.count / categoryTotal) * 360;

          return `${categoryColors[index % categoryColors.length]} ${start}deg ${currentAngle}deg`;
        })
        .join(", ")
    : "#e5eee5";

  // Recent orders
  const recentOrders = (recentOrdersResult.data ||
    []) as unknown as RecentOrderRow[];

  // Low stock products: combine variant quantities by product
  const stockRows = (lowStockResult.data || []) as unknown as LowStockRow[];

  const stockMap = new Map<string, StockAggregate>();
  stockRows.forEach((row) => {
    const product = Array.isArray(row.products)
      ? row.products[0]
      : row.products;

    if (!product) return;

    const productName = product.name;
    const stockQuantity = Number(row.stock_quantity ?? 0);
    const existing = stockMap.get(productName);

    if (existing) {
      existing.stock += stockQuantity;
      existing.variants += 1;
      existing.minimum = Math.min(existing.minimum, stockQuantity);
    } else {
      stockMap.set(productName, {
        name: productName,
        image_url: product.image_url,
        stock: stockQuantity,
        minimum: stockQuantity,
        variants: 1,
      });
    }
  });

  const lowStockProducts = Array.from(stockMap.values())
    .sort((a, b) => a.minimum - b.minimum)
    .slice(0, 4);

  // Best sellers
  const bestSellerRows = (bestSellersResult.data ||
    []) as unknown as BestSellerRow[];

  const bestSellerMap = new Map<string, BestSellerAggregate>();
  bestSellerRows.forEach((row) => {
    const name = row.product_name || "Product";
    const orderId = String(row.order_id);
    const quantity = Number(row.quantity || 0);
    const revenue = Number(row.line_total || 0);

    const existing = bestSellerMap.get(name);

    if (existing) {
      existing.units += quantity;
      existing.revenue += revenue;
      existing.orderIds.add(orderId);
    } else {
      bestSellerMap.set(name, {
        name,
        units: quantity,
        revenue,
        orderIds: new Set([orderId]),
      });
    }
  });

  const bestSellers = Array.from(bestSellerMap.values())
    .map((product) => ({
      name: product.name,
      units: product.units,
      orders: product.orderIds.size,
      revenue: product.revenue,
    }))
    .sort((a, b) => b.units - a.units)
    .slice(0, 4);

  const metrics = [
    {
      label: "Products",
      value: productsCount,
      note: "Total products in store",
      icon: Package,
      tone: "green",
      href: "/admin/products",
    },
    {
      label: "Categories",
      value: categoriesCount,
      note: "Product categories",
      icon: LayoutGrid,
      tone: "orange",
      href: "/admin/categories",
    },
    {
      label: "Orders",
      value: ordersCount,
      note: "Total orders received",
      icon: FileText,
      tone: "blue",
      href: "/admin/orders",
    },
    {
      label: "Customers",
      value: customersCount,
      note: "Registered customers",
      icon: Users,
      tone: "purple",
      href: "/admin/customers",
    },
  ];

  return (
      <main className="admin-content pf-overview">
        {/* HEADER */}

        <header className="pf-header">
          <div className="pf-header-copy">
            <p className="pf-kicker">STORE OVERVIEW</p>
            <h1>Good day, Pickle Fusion! 👋</h1>
            <p className="pf-subtitle">
              Here&apos;s what&apos;s happening with your store today.
            </p>
          </div>

          <div className="pf-header-actions">
            <AdminThemeToggle />

            <Link
              href="/admin/orders"
              className="pf-notification-button"
              aria-label="View orders and notifications"
              title="View orders"
            >
              <Bell size={21} />
            </Link>

            <div className="pf-profile-avatar" title="Pickle Fusion Admin">
              PF
            </div>
          </div>
        </header>

        {/* STATISTICS */}
        <section className="pf-stats-grid">
          {metrics.map(({ label, value, note, icon: Icon, tone, href }) => (
            <Link
              href={href}
              className={`pf-stat-card pf-stat-${tone}`}
              key={label}
            >
              <div className="pf-stat-icon">
                <Icon size={25} />
              </div>

              <div className="pf-stat-body">
                <span className="pf-stat-label">{label}</span>
                <strong className="pf-stat-value">{value}</strong>
                <span className="pf-stat-note">{note}</span>
              </div>

              <ArrowRight className="pf-stat-arrow" size={17} />
            </Link>
          ))}
        </section>

        {unavailable && (
          <div className="pf-database-note" role="status">
            <AlertTriangle size={19} />
            <p>
              Some dashboard totals are unavailable. Check Supabase permissions
              and your database connection.
            </p>
          </div>
        )}

        {/* SALES AND CATEGORIES */}
        <section className="pf-charts-grid">
          {/* SALES CHART */}
          <SalesOverview rows={salesRows} error={!!salesResult.error} />

          {/* CATEGORY OVERVIEW */}
          <article className="pf-panel pf-category-panel">
            <div className="pf-panel-heading">
              <div className="pf-panel-icon pf-green">
                <LayoutGrid size={22} />
              </div>

              <div className="pf-panel-title">
                <h2>Product Categories</h2>
                <p>Your product catalogue distribution.</p>
              </div>
            </div>

            <div className="pf-category-content">
              <div
  className="pf-donut"
  style={{
    backgroundImage: `conic-gradient(${categoryGradient})`,
  }}
>
  <div className="pf-donut-center">
    <strong>{categoriesCount}</strong>
    <span>Categories</span>
  </div>
</div>

              <div className="pf-category-info">
                {categoriesWithProducts.length ? (
                  categoriesWithProducts.slice(0, 6).map((category, index) => (
                    <div className="pf-category-row" key={category.id}>
                      <span
                        className="pf-category-dot"
                        style={{
                          background:
                            categoryColors[index % categoryColors.length],
                        }}
                      />

                      <span>{category.name}</span>
                      <strong>{category.count}</strong>
                    </div>
                  ))
                ) : (
                  <p>No products assigned to categories.</p>
                )}

                <Link href="/admin/categories" className="pf-text-link">
                  View categories <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </article>
        </section>

        {/* RECENT ORDERS, STOCK AND BEST SELLERS */}
        <section className="pf-tables-grid">
          {/* RECENT ORDERS */}
          <article className="pf-panel pf-data-panel">
            <div className="pf-panel-heading">
              <div className="pf-panel-icon pf-orange">
                <ShoppingBag size={22} />
              </div>

              <div className="pf-panel-title">
                <h2>Recent Orders</h2>
                <p>Your latest customer orders.</p>
              </div>

              <Link href="/admin/orders" className="pf-view-all">
                View all <ArrowRight size={14} />
              </Link>
            </div>

            <div className="pf-table-heading pf-orders-columns">
              <span>Order</span>
              <span>Amount</span>
              <span>Status</span>
            </div>

            {recentOrdersResult.error ? (
              <div className="pf-table-empty">
                <AlertTriangle size={30} />
                <strong>Orders unavailable</strong>
                <p>Unable to load recent orders.</p>
              </div>
            ) : recentOrders.length ? (
              <div className="pf-table-rows">
                {recentOrders.map((order) => {
                  const customer = Array.isArray(order.customers)
                    ? order.customers[0]
                    : order.customers;

                  return (
                    <div
                      className="pf-table-row pf-orders-columns"
                      key={order.id}
                    >
                      <div className="pf-order-cell">
                        <strong>#{order.order_number}</strong>
                        <span>{customer?.full_name || "Customer"}</span>
                        <small>{formatDate(order.created_at)}</small>
                      </div>

                      <strong className="pf-row-amount">
                        {currency(Number(order.total ?? 0))}
                      </strong>

                      <span
                        className={`pf-status-badge pf-status-${String(
                          order.status || "pending",
                        )
                          .toLowerCase()
                          .replaceAll("_", "-")}`}
                      >
                        {formatOrderStatus(order.status)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="pf-table-empty">
                <FileText size={30} />
                <strong>No orders yet</strong>
                <p>New customer orders will appear here.</p>
              </div>
            )}
          </article>

          {/* LOW STOCK */}
          <article className="pf-panel pf-data-panel">
            <div className="pf-panel-heading">
              <div className="pf-panel-icon pf-red">
                <AlertTriangle size={22} />
              </div>

              <div className="pf-panel-title">
                <h2>Low Stock Products</h2>
                <p>Products that need restocking.</p>
              </div>

              <Link href="/admin/inventory" className="pf-view-all">
                View all <ArrowRight size={14} />
              </Link>
            </div>

            <div className="pf-table-heading pf-stock-columns">
              <span>Product</span>
              <span>Stock</span>
            </div>

            {lowStockResult.error ? (
              <div className="pf-table-empty">
                <AlertTriangle size={30} />
                <strong>Inventory unavailable</strong>
                <p>Unable to load stock information.</p>
              </div>
            ) : lowStockProducts.length ? (
              <div className="pf-table-rows">
                {lowStockProducts.map((product) => (
                  <div
                    className="pf-table-row pf-stock-columns"
                    key={product.name}
                  >
                    <div className="pf-product-cell">
                      {product.image_url ? (
                        <Image
                          src={product.image_url}
                          alt={product.name}
                          className="pf-product-thumb"
                          width={50}
                          height={50}
                        />
                      ) : (
                        <div className="pf-product-thumb pf-product-placeholder">
                          <Package size={18} />
                        </div>
                      )}

                      <strong>{product.name}</strong>
                    </div>

                    <span
                      className={`pf-stock-badge ${
                        product.minimum <= 5 ? "is-critical" : ""
                      }`}
                    >
                      {product.minimum} left
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="pf-table-empty">
                <Boxes size={30} />
                <strong>Stock levels look good</strong>
                <p>No active variants with 10 or fewer units.</p>
              </div>
            )}
          </article>

          {/* BEST SELLERS */}
          <article className="pf-panel pf-data-panel">
            <div className="pf-panel-heading">
              <div className="pf-panel-icon pf-yellow">
                <Star size={22} />
              </div>

              <div className="pf-panel-title">
                <h2>Best Selling Products</h2>
                <p>Your top performing products.</p>
              </div>

              <Link href="/admin/products" className="pf-view-all">
                View all <ArrowRight size={14} />
              </Link>
            </div>

            <div className="pf-table-heading pf-best-columns">
              <span>Product</span>
              <span>Orders</span>
              <span>Revenue</span>
            </div>

            {bestSellersResult.error ? (
              <div className="pf-table-empty">
                <AlertTriangle size={30} />
                <strong>Sales rankings unavailable</strong>
                <p>Unable to load product sales.</p>
              </div>
            ) : bestSellers.length ? (
              <div className="pf-table-rows">
                {bestSellers.map((product) => (
                  <div
                    className="pf-table-row pf-best-columns"
                    key={product.name}
                  >
                    <strong className="pf-best-product-name">
                      {product.name}
                    </strong>

                    <strong className="pf-best-order-count">
                      {product.orders}
                    </strong>

                    <strong className="pf-best-revenue">
                      {currency(product.revenue)}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <div className="pf-table-empty">
                <Star size={30} />
                <strong>No sales rankings yet</strong>
                <p>Paid product sales will appear here.</p>
              </div>
            )}
          </article>
        </section>
      </main>
  );
}
