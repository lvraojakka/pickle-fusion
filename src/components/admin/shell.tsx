import type { ReactNode } from "react";
import Link from "next/link";
import { requireAdmin, signOutAdmin } from "@/lib/admin/auth";
import Image from "next/image";

const links = [
  ["Overview", "/admin"],
  ["Products", "/admin/products"],
  ["Categories", "/admin/categories"],
  ["Orders", "/admin/orders"],
  ["Customers", "/admin/customers"],
  ["Inventory", "/admin/inventory"],
  ["Coupons", "/admin/coupons"],
  ["Settings", "/admin/settings"],
];

const sidebarImage =
  "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/admin-assets/pickle-sidebar.png";
const sidebarLogo =
  "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/admin-assets/pickle-fusion-logo.png";

export async function AdminShell({ children }: { children: ReactNode }) {
  await requireAdmin();

  async function handleSignOut() {
    "use server";

    await signOutAdmin();
  }

  return (
    <div className="admin-root">
      <aside className="admin-sidebar">
        <Link href="/admin" className="admin-brand">
          <Image
            src={sidebarLogo}
            alt="Pickle Fusion"
            width={180}
            height={60}
            sizes="180px"
            className="admin-brand-logo"
          />
        </Link>

        <nav aria-label="Admin navigation">
          {links.map(([name, href]) => (
            <Link key={href} href={href}>
              {name}
            </Link>
          ))}
        </nav>

        <div className="admin-sidebar-image">
          <Image
            src={sidebarImage}
            alt=""
            width={300}
            height={300}
            sizes="300px"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        </div>
        <form action={handleSignOut} className="admin-sidebar-actions">
          <button type="submit" className="admin-signout">
            Sign out
          </button>
        </form>
      </aside>

      <div className="admin-main">{children}</div>
    </div>
  );
}
