import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Boxes,
  CalendarDays,
  FileText,
  LayoutGrid,
  Package,
  ShoppingBag,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';

import { AdminShell } from '@/components/admin/shell';
import { requireAdmin } from '@/lib/admin/auth';

type MetricResult = {
  count: number | null;
  error?: unknown;
};

export default async function AdminDashboard() {
  const { client } = await requireAdmin();

  const [products, categories, orders, customers] = await Promise.all([
    client.from('products').select('id', { count: 'exact', head: true }),
    client.from('categories').select('id', { count: 'exact', head: true }),
    client.from('orders').select('id', { count: 'exact', head: true }),
    client.from('customers').select('id', { count: 'exact', head: true }),
  ]);

  const metrics = [
    {
      label: 'Products',
      result: products as MetricResult,
      note: 'Total products in store',
      icon: Package,
      tone: 'green',
      href: '/admin/products',
    },
    {
      label: 'Categories',
      result: categories as MetricResult,
      note: 'Product categories',
      icon: LayoutGrid,
      tone: 'orange',
      href: '/admin/categories',
    },
    {
      label: 'Orders',
      result: orders as MetricResult,
      note: 'Total orders received',
      icon: FileText,
      tone: 'blue',
      href: '/admin/orders',
    },
    {
      label: 'Customers',
      result: customers as MetricResult,
      note: 'Registered customers',
      icon: Users,
      tone: 'purple',
      href: '/admin/customers',
    },
  ];

  const unavailable = metrics.some(({ result }) => result.error);

  const productCount = products.error ? null : products.count;
  const categoryCount = categories.error ? null : categories.count;

  return (
    <AdminShell>
      <main className="admin-content pf-overview">
        {/* Page heading */}
        <header className="pf-header">
          <div className="pf-header-copy">
            <p className="pf-kicker">STORE OVERVIEW</p>
            <h1>Good day, Pickle Fusion!</h1>
            <p className="pf-subtitle">
              Here&apos;s a quick snapshot of your store&apos;s
              performance and activity.
            </p>
          </div>
        </header>

        {/* Database-backed metrics */}
        <section
          className="pf-stats-grid"
          aria-label="Store statistics"
        >
          {metrics.map(({ label, result, note, icon: Icon, tone, href }) => {
            const value = result.error
              ? '—'
              : (result.count ?? '—');

            return (
              <Link
                href={href}
                className={`pf-stat-card pf-stat-${tone}`}
                key={label}
              >
                <div className="pf-stat-icon">
                  <Icon size={27} strokeWidth={1.9} />
                </div>

                <div className="pf-stat-body">
                  <span className="pf-stat-label">{label}</span>
                  <strong className="pf-stat-value">{value}</strong>
                  <span className="pf-stat-note">{note}</span>
                </div>

                <ArrowRight className="pf-stat-arrow" size={17} />
              </Link>
            );
          })}
        </section>

        {unavailable && (
          <div className="pf-database-note" role="status">
            <AlertTriangle size={19} />
            <p>
              Some totals are unavailable. Check the database tables,
              administrator read permissions, and Supabase connection.
            </p>
          </div>
        )}

        {/* Sales and category summaries */}
        <section className="pf-charts-grid">
          <article className="pf-panel pf-sales-panel">
            <div className="pf-panel-heading">
              <div className="pf-panel-icon pf-green">
                <TrendingUp size={23} />
              </div>

              <div className="pf-panel-title">
                <h2>Sales Overview</h2>
                <p>Track your store&apos;s sales and orders over time.</p>
              </div>

              <div className="pf-period">
                <CalendarDays size={16} />
                <span>Sales history</span>
              </div>
            </div>

            <div className="pf-chart-empty">
              <div className="pf-empty-chart-icon">
                <TrendingUp size={28} />
              </div>
              <strong>Sales insights coming soon</strong>
              <p>
                Connect your order dates and sales amounts to display
                an accurate sales chart here.
              </p>
              <Link href="/admin/orders" className="pf-text-link">
                View orders <ArrowRight size={14} />
              </Link>
            </div>
          </article>

          <article className="pf-panel pf-category-panel">
            <div className="pf-panel-heading">
              <div className="pf-panel-icon pf-green">
                <LayoutGrid size={22} />
              </div>

              <div className="pf-panel-title">
                <h2>Product Categories</h2>
                <p>Overview of your product catalogue.</p>
              </div>
            </div>

            <div className="pf-category-content">
              <div className="pf-donut">
                <div className="pf-donut-center">
                  <strong>{categoryCount ?? '—'}</strong>
                  <span>Categories</span>
                </div>
              </div>

              <div className="pf-category-info">
                <div className="pf-category-row">
                  <span className="pf-category-dot" />
                  <span>Category records</span>
                  <strong>{categoryCount ?? '—'}</strong>
                </div>

                <p>
                  {categories.error
                    ? 'Category information is unavailable.'
                    : 'Manage the categories assigned to your products.'}
                </p>

                <Link href="/admin/categories" className="pf-text-link">
                  View categories <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </article>
        </section>

        {/* Store management panels */}
        <section className="pf-tables-grid">
          <article className="pf-panel pf-data-panel">
            <div className="pf-panel-heading">
              <div className="pf-panel-icon pf-orange">
                <ShoppingBag size={22} />
              </div>

              <div className="pf-panel-title">
                <h2>Recent Orders</h2>
                <p>Your latest customer orders.</p>
              </div>

              <Link
                href="/admin/orders"
                className="pf-view-all"
                aria-label="View all orders"
              >
                View all <ArrowRight size={14} />
              </Link>
            </div>

            <div className="pf-table-heading pf-orders-columns">
              <span>Order</span>
              <span>Amount</span>
              <span>Status</span>
            </div>

            <div className="pf-table-empty">
              <FileText size={34} />
              <strong>
                {orders.error ? 'Orders unavailable' : 'No order details yet'}
              </strong>
              <p>
                {orders.error
                  ? 'Check your orders table and read permissions.'
                  : orders.count === 0
                    ? 'New customer orders will appear here.'
                    : 'Open Orders to review your order records.'}
              </p>
            </div>
          </article>

          <article className="pf-panel pf-data-panel">
            <div className="pf-panel-heading">
              <div className="pf-panel-icon pf-red">
                <AlertTriangle size={22} />
              </div>

              <div className="pf-panel-title">
                <h2>Low Stock Products</h2>
                <p>Products that need restocking.</p>
              </div>

              <Link
                href="/admin/inventory"
                className="pf-view-all"
                aria-label="View inventory"
              >
                View all <ArrowRight size={14} />
              </Link>
            </div>

            <div className="pf-table-heading pf-stock-columns">
              <span>Product</span>
              <span>Stock</span>
            </div>

            <div className="pf-table-empty">
              <Boxes size={34} />
              <strong>Inventory summary</strong>
              <p>
                Connect your inventory stock quantities to identify
                products that need restocking.
              </p>
              <Link href="/admin/inventory" className="pf-text-link">
                View inventory <ArrowRight size={14} />
              </Link>
            </div>
          </article>

          <article className="pf-panel pf-data-panel">
            <div className="pf-panel-heading">
              <div className="pf-panel-icon pf-yellow">
                <Star size={22} />
              </div>

              <div className="pf-panel-title">
                <h2>Best Selling Products</h2>
                <p>Your top performing products.</p>
              </div>

              <Link
                href="/admin/products"
                className="pf-view-all"
                aria-label="View products"
              >
                View all <ArrowRight size={14} />
              </Link>
            </div>

            <div className="pf-table-heading pf-best-columns">
              <span>Product</span>
              <span>Orders</span>
              <span>Revenue</span>
            </div>

            <div className="pf-table-empty">
              <Star size={34} />
              <strong>Sales rankings coming soon</strong>
              <p>
                Product sales and order-item data are needed to
                calculate your best sellers.
              </p>
              <Link href="/admin/products" className="pf-text-link">
                View products <ArrowRight size={14} />
              </Link>
            </div>
          </article>
        </section>
      </main>
    </AdminShell>
  );
}

