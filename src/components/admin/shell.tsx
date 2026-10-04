import type { ReactNode } from 'react';
import Link from 'next/link';
import { requireAdmin, signOutAdmin } from '@/lib/admin/auth';

const links = [['Overview','/admin'],['Products','/admin/products'],['Categories','/admin/categories'],['Orders','/admin/orders'],['Customers','/admin/customers'],['Inventory','/admin/inventory'],['Coupons','/admin/coupons'],['Settings','/admin/settings']];
export async function AdminShell({ children }: { children: ReactNode }) {
  await requireAdmin();
  return <div className="admin-root"><aside className="admin-sidebar"><Link href="/admin" className="admin-brand"><span>PF</span><strong>Pickle Fusion<small>OPERATIONS</small></strong></Link><nav aria-label="Admin navigation">{links.map(([name,href])=><Link key={href} href={href}>{name}</Link>)}</nav><form action={signOutAdmin}><button className="admin-signout">Sign out</button></form></aside><div className="admin-main"><header className="admin-topbar"><span>Store administration</span><span>Restricted access</span></header>{children}</div></div>;
}
