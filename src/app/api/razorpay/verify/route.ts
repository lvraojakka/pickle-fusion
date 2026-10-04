import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifyRazorpayPaymentSignature, verifyOrderAccess } from '@/lib/payments/crypto';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  const accessSecret = process.env.ORDER_ACCESS_SECRET || secret;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || !accessSecret || !url || !serviceKey) return NextResponse.json({ error: 'Payment verification is not configured.' }, { status: 503 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 }); }
  const orderId = typeof body.orderId === 'string' ? body.orderId : '';
  const paymentId = typeof body.paymentId === 'string' ? body.paymentId : '';
  const razorpayOrderId = typeof body.razorpayOrderId === 'string' ? body.razorpayOrderId : '';
  const signature = typeof body.signature === 'string' ? body.signature : '';
  const token = typeof body.accessToken === 'string' ? body.accessToken : '';
  if (!/^[0-9a-f-]{36}$/i.test(orderId) || !/^pay_[A-Za-z0-9]+$/.test(paymentId) || !/^order_[A-Za-z0-9]+$/.test(razorpayOrderId) || !verifyOrderAccess(token, orderId, accessSecret) || !verifyRazorpayPaymentSignature(razorpayOrderId, paymentId, signature, secret)) return NextResponse.json({ error: 'Payment verification failed.' }, { status: 400 });
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: order, error } = await db.from('orders').select('id,order_number,total,razorpay_order_id,payment_status,stock_released_at').eq('id', orderId).maybeSingle();
  if (error) return NextResponse.json({ error: 'Could not verify order.' }, { status: 503 });
  if (!order || order.razorpay_order_id !== razorpayOrderId) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  if (order.payment_status === 'PAID') return NextResponse.json({ orderId, orderNumber: order.order_number, status: 'PAID' }, { headers: { 'Cache-Control': 'no-store' } });
  const released = Boolean(order.stock_released_at);
  let update = db.from('orders').update({ razorpay_payment_id: paymentId, payment_status: 'PAID', status: released ? 'REFUND_PENDING' : 'CONFIRMED' })
    .eq('id', orderId).eq('razorpay_order_id', razorpayOrderId).in('payment_status', ['PENDING', 'FAILED']);
  update = released ? update.not('stock_released_at', 'is', null) : update.is('stock_released_at', null);
  const { data: updated, error: updateError } = await update.select('id').maybeSingle();
  if (updateError) return NextResponse.json({ error: 'Could not record payment.' }, { status: 503 });
  if (!updated) {
    const { data: latest } = await db.from('orders').select('payment_status,order_number,stock_released_at').eq('id', orderId).maybeSingle();
    if (latest?.stock_released_at) {
      const { error: reconcileError } = await db.from('orders').update({ payment_status: 'PAID', status: 'REFUND_PENDING', razorpay_payment_id: paymentId })
        .eq('id', orderId).in('payment_status', ['PENDING', 'FAILED']).not('stock_released_at', 'is', null);
      if (reconcileError) return NextResponse.json({ error: 'Could not reconcile late payment.' }, { status: 503 });
      return NextResponse.json({ orderId, orderNumber: order.order_number, status: 'REFUND_PENDING' }, { headers: { 'Cache-Control': 'no-store' } });
    }
    if (latest?.payment_status !== 'PAID') return NextResponse.json({ error: 'Payment state changed. Contact support if your account was charged.' }, { status: 409 });
  } else if (!released) {
    // Expiration can win between the initial read and the conditional payment
    // update. Reconcile to refund pending instead of reviving released stock.
    const { data: latest } = await db.from('orders').select('payment_status,stock_released_at').eq('id', orderId).maybeSingle();
    if (latest?.stock_released_at) {
      const { error: reconcileError } = await db.from('orders').update({ payment_status: 'PAID', status: 'REFUND_PENDING', razorpay_payment_id: paymentId })
        .eq('id', orderId).in('payment_status', ['PENDING', 'FAILED']).not('stock_released_at', 'is', null);
      if (reconcileError) return NextResponse.json({ error: 'Could not reconcile late payment.' }, { status: 503 });
      return NextResponse.json({ orderId, orderNumber: order.order_number, status: 'REFUND_PENDING' }, { headers: { 'Cache-Control': 'no-store' } });
    }
  }
  return NextResponse.json({ orderId, orderNumber: order.order_number, status: released ? 'REFUND_PENDING' : 'PAID' }, { headers: { 'Cache-Control': 'no-store' } });
}
