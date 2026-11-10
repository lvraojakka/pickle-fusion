
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingBag,
  Users,
  Boxes,
  TicketPercent,
  Settings,
} from "lucide-react";

const links = [
  { name: "Overview", href: "/admin", icon: LayoutDashboard },
  { name: "Products", href: "/admin/products", icon: Package },
  { name: "Categories", href: "/admin/categories", icon: Layers },
  { name: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { name: "Customers", href: "/admin/customers", icon: Users },
  { name: "Inventory", href: "/admin/inventory", icon: Boxes },
  { name: "Coupons", href: "/admin/coupons", icon: TicketPercent },
  { name: "Settings", href: "/admin/settings", icon: Settings },
];

export default function AdminNavLinks() {
  const pathname = usePathname();

  return (
    <nav className="admin-nav-links" aria-label="Admin navigation">
      {links.map(({ name, href, icon: Icon }) => {
        const active =
          href === "/admin"
            ? pathname === "/admin"
            : pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={href}
            href={href}
            className={`admin-nav-link ${active ? "active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={19} strokeWidth={1.9} />
            <span>{name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
