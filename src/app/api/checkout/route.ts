import { createHmac, randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { checkoutFingerprint, clientAddressForRateLimit, isValidIdempotencyKey, parseCheckoutInput } from '@/lib/payments/checkout';
import { randomOrderNumber, signOrderAccess } from '@/lib/payments/crypto';
import { createRazorpayOrder } from '@/lib/payments/razorpay';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function adminDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function POST(request: NextRequest) {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const accessSecret = process.env.ORDER_ACCESS_SECRET || keySecret;
  if (!keyId || !keySecret || !accessSecret) return NextResponse.json({ error: 'Online checkout is not configured.' }, { status: 503 });
  const db = adminDb();
  if (!db) return NextResponse.json({ error: 'Order service is not configured.' }, { status: 503 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 }); }
  const input = parseCheckoutInput(body);
  if (!input) return NextResponse.json({ error: 'Check your contact, delivery details, and selected items.' }, { status: 400 });

  const suppliedKey = request.headers.get('idempotency-key');
  if (suppliedKey && !isValidIdempotencyKey(suppliedKey)) {
    return NextResponse.json({ error: 'Invalid idempotency key.' }, { status: 400 });
  }
  const requestKey = suppliedKey || randomUUID();
  const addressIdentity = clientAddressForRateLimit(request.headers.get('x-real-ip'), request.headers.get('x-forwarded-for'));
  const identityHash = createHmac('sha256', accessSecret).update(addressIdentity).digest('hex');
  const { data: allowed, error: rateError } = await db.rpc('consume_checkout_rate_limit', { p_identity_hash: identityHash });
  if (rateError) return NextResponse.json({ error: 'Checkout is temporarily unavailable.' }, { status: 503 });
  if (!allowed) return NextResponse.json({ error: 'Too many checkout attempts. Please wait a few minutes.' }, { status: 429, headers: { 'Retry-After': '600', 'Cache-Control': 'no-store' } });
  // Bind the key to validated contact, address and cart data without a second
  // persisted copy of customer PII.
  const fingerprint = checkoutFingerprint(input);
  const { data: checkout, error: checkoutError } = await db.rpc('create_checkout_order', {
    p_request_key: requestKey,
    p_fingerprint: fingerprint,
    p_order_number: randomOrderNumber(),
    p_customer: input.customer,
    p_address: input.address,
    p_items: input.items.map(({ slug, weight, quantity }) => ({ slug, weight, quantity })),
  });
  if (checkoutError || !checkout) {
    const message = checkoutError?.message || '';
    if (message.includes('INSUFFICIENT_STOCK')) return NextResponse.json({ error: 'One or more items no longer have enough stock. Please update your cart.' }, { status: 409 });
    if (message.includes('Idempotency key reused')) return NextResponse.json({ error: 'This checkout key was already used for different details. Refresh your cart and try again.' }, { status: 409 });
    if (message.includes('unavailable') || message.includes('Invalid checkout')) return NextResponse.json({ error: 'One or more selected items are unavailable.' }, { status: 400 });
    return NextResponse.json({ error: 'Could not create the order.' }, { status: 503 });
  }

  if (checkout.existing && checkout.payment_status === 'PAID') {
    return NextResponse.json({ error: 'This checkout is already paid. Open your order confirmation.' }, { status: 409, headers: { 'Cache-Control': 'no-store' } });
  }
  if (checkout.existing && checkout.status === 'CANCELLED') {
    return NextResponse.json({ error: 'This checkout has expired. Start a new checkout.' }, { status: 409, headers: { 'Cache-Control': 'no-store' } });
  }

  let razorpayOrderId = typeof checkout.razorpay_order_id === 'string' ? checkout.razorpay_order_id : '';
  if (checkout.existing && !razorpayOrderId) {
    // Another request with this key is currently creating the gateway order.
    // Let the caller retry; never create a second Razorpay order for one key.
    return NextResponse.json({ error: 'Checkout is being prepared. Please retry shortly.' }, { status: 409, headers: { 'Retry-After': '2', 'Cache-Control': 'no-store' } });
  }
  if (!checkout.existing) {
    try {
      const razorOrder = await createRazorpayOrder({ amount: checkout.subtotal * 100, receipt: checkout.order_number, keyId, keySecret });
      const { data: linked, error: linkError } = await db.rpc('link_checkout_payment_order', {
        p_order_id: checkout.id, p_razorpay_order_id: razorOrder.id,
      });
      if (linkError || !linked) throw new Error('Could not link payment order');
      razorpayOrderId = linked;
    } catch {
      await db.rpc('release_checkout_stock', { p_order_id: checkout.id });
      return NextResponse.json({ error: 'Payment setup failed. Please try again or contact the business.' }, { status: 502 });
    }
  }

  const accessToken = signOrderAccess(checkout.id, accessSecret);
  return NextResponse.json({ orderId: checkout.id, orderNumber: checkout.order_number, amount: checkout.subtotal * 100, currency: 'INR', razorpayOrderId, keyId, accessToken }, {
    status: checkout.existing ? 200 : 201, headers: { 'Cache-Control': 'no-store' },
  });
}
