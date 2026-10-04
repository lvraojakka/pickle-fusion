# Pickle Fusion

Mobile-first storefront and operations dashboard for Pickle Fusion, built with Next.js, TypeScript, and Supabase. The customer catalog reads from Supabase when configured; local catalog data is a development fallback only. Supplied poster art is retained under `public/`. The FSSAI registration certificate is excluded from version control.

## Run locally

1. Install Node.js 20+ and run `npm install`.
2. Copy `.env.example` to `.env.local` and fill the Supabase URL and anon key.
3. Run every SQL migration in `supabase/migrations/` in filename order.
4. Create an Auth user for each administrator, then promote it with `update public.profiles set role = 'admin' where id = '<auth-user-uuid>';` in the Supabase SQL editor.
5. Run `npm run dev` and visit http://localhost:3000.

Commands: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Supabase and admin

The migrations create the catalog, variants, customers, addresses, orders, coupons, reviews, inventory, settings, RLS policies, storage policies, and transactional checkout/inventory functions. Keep `SUPABASE_SERVICE_ROLE_KEY` server-only. The admin dashboard requires a signed-in Auth user whose `profiles.role` is `admin`; RLS remains the authorization boundary for database actions. Public product images are served from the configured Supabase storage bucket.

Apply migrations to a staging project and verify the admin role, storage bucket, and policies before deployment. Customer pages deliberately do not fall back to the local catalog in production.

## Payments and shipping

Checkout recalculates prices from the database, creates the order transactionally, reserves tracked stock, and verifies Razorpay signatures server-side. Set Razorpay keys and webhook secret only as server environment variables. Payment acceptance is not verified against a live Razorpay account in this repository. Shipping integration exposes a Shiprocket service layer and authenticated status webhook; shipment creation/AWB assignment need business parcel and pickup details and are not wired into the admin workflow. Shipping charges remain unconfigured and checkout labels them “To be confirmed.”

## Before taking live orders

- Configure all variables in `.env.example`, deploy migrations, and test Razorpay and Supabase in staging.
- Confirm shipping rates, delivery coverage, refund/cancellation terms, privacy policy, and terms with the business; the related pages disclose missing approved terms.
- Add actual product photographs and business-approved ingredient, storage, shelf-life, and product descriptions. The current catalog avoids invented product claims.
- Create and verify admin accounts, test recovery and access controls, and configure Shiprocket pickup/address/parcel settings if shipping automation is needed.
- Add a scheduled cleanup for old checkout rate-limit rows if this table grows.

The food-safety page does not publish registration or proprietor details. No customer reviews or ratings are fabricated. Unit tests cover catalog/cart/payment validation; they do not replace live provider, migration, browser, accessibility, or end-to-end verification.
