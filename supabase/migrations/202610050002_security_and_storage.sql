-- Server-mediated admin authorization. The function owner can read profiles without
-- recursively invoking profiles RLS; the role column itself is never user-editable.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles(id, full_name)
  values (new.id, nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Every application table is protected. Public storefront access is read-only and
-- limited to active catalogue rows; orders and customer data are server-only.
alter table public.customers enable row level security;
alter table public.addresses enable row level security;
alter table public.coupons enable row level security;
alter table public.coupon_usages enable row level security;
alter table public.reviews enable row level security;
alter table public.homepage_settings enable row level security;
alter table public.site_settings enable row level security;
alter table public.inventory_movements enable row level security;

drop policy if exists "Public reads active categories" on public.categories;
drop policy if exists "Public reads active products" on public.products;
drop policy if exists "Public reads active variants" on public.product_variants;
drop policy if exists "Public reads product images" on public.product_images;
drop policy if exists "Admins manage products" on public.products;
drop policy if exists "Admins manage variants" on public.product_variants;

create policy "Anyone reads categories" on public.categories
  for select to anon, authenticated using (true);
create policy "Anyone reads active products" on public.products
  for select to anon, authenticated using (is_active);
create policy "Anyone reads variants of active products" on public.product_variants
  for select to anon, authenticated using (
    is_active and exists (
      select 1 from public.products p where p.id = product_id and p.is_active
    )
  );
create policy "Anyone reads images of active products" on public.product_images
  for select to anon, authenticated using (
    exists (select 1 from public.products p where p.id = product_id and p.is_active)
  );

create policy "Users read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "Admins manage profiles" on public.profiles
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "Admins manage categories" on public.categories
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage products" on public.products
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage variants" on public.product_variants
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage product images" on public.product_images
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage customers" on public.customers
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage addresses" on public.addresses
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage orders" on public.orders
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage order items" on public.order_items
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage coupons" on public.coupons
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage coupon usages" on public.coupon_usages
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Anyone reads approved reviews" on public.reviews
  for select to anon, authenticated using (approved);
create policy "Admins manage reviews" on public.reviews
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Anyone reads homepage settings" on public.homepage_settings
  for select to anon, authenticated using (true);
create policy "Admins manage homepage settings" on public.homepage_settings
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage site settings" on public.site_settings
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins manage inventory movements" on public.inventory_movements
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Atomically reserve tracked inventory while an order is created. A NULL stock
-- count means the business has not enabled tracking for that variant.
create or replace function public.reserve_variant_stock(p_variant_id uuid, p_quantity integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_stock integer;
begin
  if p_quantity is null or p_quantity < 1 then
    raise exception 'Quantity must be a positive integer';
  end if;

  select v.stock_quantity into current_stock
  from public.product_variants v
  where v.id = p_variant_id and v.is_active
  for update;

  if not found then
    return false;
  end if;
  if current_stock is null then
    return true;
  end if;
  if current_stock < p_quantity then
    return false;
  end if;

  update public.product_variants
    set stock_quantity = current_stock - p_quantity, updated_at = now()
    where id = p_variant_id;
  insert into public.inventory_movements(variant_id, quantity_delta, note)
    values (p_variant_id, -p_quantity, 'Reserved for order');
  return true;
end;
$$;
revoke all on function public.reserve_variant_stock(uuid, integer) from public, anon, authenticated;
grant execute on function public.reserve_variant_stock(uuid, integer) to service_role;

-- Role assignment is deliberately an operator action after the first user registers:
-- update public.profiles set role = 'admin' where id = '<auth.users id>';
-- Do not expose SUPABASE_SERVICE_ROLE_KEY to browser bundles.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public reads product images" on storage.objects;
drop policy if exists "Admins upload product images" on storage.objects;
drop policy if exists "Admins update product images" on storage.objects;
drop policy if exists "Admins delete product images" on storage.objects;
create policy "Public reads product image objects" on storage.objects
  for select to anon, authenticated using (bucket_id = 'product-images');
create policy "Admins upload product images" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and (select public.is_admin()));
create policy "Admins update product images" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and (select public.is_admin()))
  with check (bucket_id = 'product-images' and (select public.is_admin()));
create policy "Admins delete product images" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and (select public.is_admin()));
