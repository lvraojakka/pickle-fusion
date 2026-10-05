# Pickle Fusion

> **Where Spice Meets Bite**

Pickle Fusion is a mobile-first direct-to-consumer food e-commerce platform built for selling premium Indian pickles online.

The application provides a customer storefront, product catalogue, variants, cart, checkout, order management, authentication, administration tools, payment integration, shipping integration, and Supabase-backed data management.

---

## ✨ Features

### Customer Storefront

- Mobile-first responsive design
- Premium Pickle Fusion branding
- Product catalogue
- Product categories
- Product detail pages
- Product variant/size selection
- Dynamic pricing from Supabase
- Shopping cart
- Guest/customer checkout
- Order confirmation
- WhatsApp ordering/support
- Customer account functionality
- Policy and food-safety information pages
- Responsive navigation
- SEO-friendly page structure

### Product Catalogue

The initial catalogue includes:

#### Regular Pickles

- Chicken Boneless
- Chicken With Bone
- Mutton Boneless
- Mutton With Bone
- Prawns

#### Gongura Pickles

- Gongura Chicken Boneless
- Gongura Chicken With Bone
- Gongura Mutton With Bone
- Gongura Mutton Boneless
- Gongura Prawns

Product pricing and variants are stored in the database and are intended to be the source of truth.

The local catalogue is retained only as development/fallback data where applicable.

---

## 🛒 E-commerce

The application supports:

- Product variants
- Quantity selection
- Cart management
- Server-side price validation
- Checkout
- Order creation
- Inventory reservation
- Customer information
- Address management
- Coupon infrastructure
- Order status handling
- Payment verification
- Shipping integration layer

Checkout must never trust prices supplied by the browser. Prices are recalculated from the database before an order is finalized.

---

## 💳 Payments

Razorpay is integrated through a server-side payment flow.

The application is designed to:

1. Validate the cart.
2. Recalculate product prices from Supabase.
3. Create the order transactionally.
4. Create the Razorpay payment order.
5. Accept the payment response.
6. Verify the Razorpay signature server-side.
7. Process payment webhooks.
8. Protect against duplicate webhook processing.
9. Update the order/payment state.

### Important

Live payment acceptance has not been verified against a production Razorpay account in this repository.

Before accepting real orders:

- Configure production Razorpay credentials.
- Configure the webhook.
- Verify the webhook secret.
- Test successful payments.
- Test failed payments.
- Test cancelled payments.
- Test duplicate webhook delivery.
- Verify refund/cancellation handling.

Never expose Razorpay secret credentials to the browser.

---

## 🚚 Shipping

Shiprocket integration is provided through a service abstraction.

The project supports the foundation required for:

- Authentication
- Shipment operations
- Shipping status updates
- Webhook handling

Shipment creation and AWB assignment require the business's actual:

- Pickup address
- Parcel dimensions
- Parcel weight
- Shipping configuration
- Delivery coverage
- Shipping rates

These details must be configured and verified before automated shipping is enabled.

Until shipping rates are approved, checkout may display shipping charges as:

> **To be confirmed**

Do not advertise free shipping unless the business has explicitly approved that policy.

---

## 🗄️ Database

The application uses Supabase PostgreSQL.

The database migrations create the infrastructure for:

- Products
- Product variants
- Product categories
- Customers
- Customer addresses
- Orders
- Order items
- Payments
- Coupons
- Reviews
- Inventory
- Settings
- Checkout/inventory functions
- Row Level Security policies
- Storage policies

Supabase is the production source of truth for catalogue and transactional data.

---

## 🔐 Authentication & Authorization

Supabase Auth is used for authentication.

Administrative access requires:

1. A valid Supabase Auth account.
2. A corresponding `public.profiles` record.
3. The profile having:

```text
role = admin