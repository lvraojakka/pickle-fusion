import { AdminShell } from '@/components/admin/shell';
import { requireAdmin } from '@/lib/admin/auth';
export default async function AdminDashboard() {
 const {client}=await requireAdmin();
 const [products,categories,orders,customers]=await Promise.all([
  client.from('products').select('id',{count:'exact',head:true}), client.from('categories').select('id',{count:'exact',head:true}),
  client.from('orders').select('id',{count:'exact',head:true}), client.from('customers').select('id',{count:'exact',head:true}),
 ]);
 const metrics=[['Products',products],['Categories',categories],['Orders',orders],['Customers',customers]];
 const unavailable=metrics.some(([,result])=>(result as {error?:unknown}).error);
 return <AdminShell><main className="admin-content"><p className="admin-kicker">Store overview</p><h1>Good day, Pickle Fusion</h1><p className="admin-subtitle">Operations snapshot from the connected store database.</p><div className="admin-cards">{metrics.map(([label,result])=><article className="admin-card" key={label as string}><span>{label as string}</span><b>{(result as {count:number|null;error?:unknown}).error?'—':(result as {count:number|null}).count??'—'}</b></article>)}</div>{unavailable&&<p className="admin-note">Some totals are unavailable because the database tables or administrator read policies are not configured. No sample numbers are shown.</p>}<section className="admin-panel"><h2>Operations</h2><p className="admin-muted">Use the navigation to review catalogue and store records. Changes remain disabled until each operation has a verified server-side workflow and matching RLS policy.</p><div className="admin-note">Secure access is verified from the signed-in Supabase user and the administrator role in <code>profiles</code>.</div></section></main></AdminShell>;
}
