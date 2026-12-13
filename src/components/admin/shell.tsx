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

// Light mode images
const sidebarImage =
  "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/admin-assets/pickle-sidebar.png";

const sidebarLogo =
  "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/admin-assets/pickle-fusion-logo.png";

// Dark mode images
const sidebarDarkImage =
  "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/admin-assets/pickle-fusion-sidebar-dark.png";

const sidebarLogoDark =
  "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/admin-assets/pickle-fusion-logo-dark.png";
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
          {/* Light mode logo */}
          <Image
            src={sidebarLogo}
            alt="Pickle Fusion"
            width={180}
            height={60}
            sizes="180px"
            quality={75}
            className="admin-brand-logo admin-light-image"
          />

          {/* Dark mode logo */}
          <Image
            src={sidebarLogoDark}
            alt="Pickle Fusion"
            width={180}
            height={60}
            sizes="180px"
            quality={75}
            className="admin-brand-logo admin-dark-image"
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
          {/* Light mode sidebar image */}
          <Image
            src={sidebarImage}
            alt=""
            width={300}
            height={300}
            sizes="300px"
            quality={75}
            loading="lazy"
            className="admin-sidebar-photo admin-light-image"
          />

          {/* Dark mode sidebar image */}
          <Image
            src={sidebarDarkImage}
            alt=""
            width={300}
            height={300}
            sizes="300px"
            quality={75}
            loading="lazy"
            className="admin-sidebar-photo admin-dark-image"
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
