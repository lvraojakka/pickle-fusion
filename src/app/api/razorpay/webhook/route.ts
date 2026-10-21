
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifyRazorpayWebhookSignature } from '@/lib/payments/crypto';
import { createOrderShipment } from '@/lib/shipping/create-order-shipment';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function createShipmentSafely(orderId: string): Promise<void> {
  try {
    await createOrderShipment(orderId);
  } catch (error) {
    // Payment has already been recorded. Do not report it as failed because
    // Shiprocket may be temporarily unavailable.
    console.error(
      '[Shiprocket] Shipment creation failed for order:',
      orderId,
      error instanceof Error ? error.message : 'Unknown error',
    );
  }
}

export async function POST(request: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!secret || !url || !serviceKey) {
    return NextResponse.json(
      { error: 'Webhook is not configured.' },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  const signature = request.headers.get('x-razorpay-signature') || '';

  if (!verifyRazorpayWebhookSignature(rawBody, signature, secret)) {
    return NextResponse.json(
      { error: 'Invalid webhook signature.' },
      { status: 400 },
    );
  }

  let event: Record<string, unknown>;

  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: 'Invalid webhook body.' },
      { status: 400 },
    );
  }

  const type = event?.event;

  if (
    typeof type !== 'string' ||
    ![
      'payment.captured',
      'order.paid',
      'payment.failed',
      'order.expired',
    ].includes(type)
  ) {
    return NextResponse.json({ received: true });
  }

  const payload =
    event.payload && typeof event.payload === 'object'
      ? (event.payload as Record<string, unknown>)
      : {};

  const paymentPayload =
    payload.payment && typeof payload.payment === 'object'
      ? (payload.payment as Record<string, unknown>)
      : {};

  const orderPayload =
    payload.order && typeof payload.order === 'object'
      ? (payload.order as Record<string, unknown>)
      : {};

  const payment =
    paymentPayload.entity && typeof paymentPayload.entity === 'object'
      ? (paymentPayload.entity as Record<string, unknown>)
      : null;

  const orderEntity =
    orderPayload.entity && typeof orderPayload.entity === 'object'
      ? (orderPayload.entity as Record<string, unknown>)
      : null;

  const razorpayOrderId =
    typeof payment?.order_id === 'string'
      ? payment.order_id
      : typeof orderEntity?.id === 'string'
        ? orderEntity.id
        : '';

  const paymentId = typeof payment?.id === 'string' ? payment.id : '';

  if (
    !/^order_[A-Za-z0-9]+$/.test(razorpayOrderId) ||
    (type !== 'order.paid' &&
      type !== 'order.expired' &&
      !/^pay_[A-Za-z0-9]+$/.test(paymentId))
  ) {
    return NextResponse.json(
      { error: 'Missing payment reference.' },
      { status: 400 },
    );
  }

  const db = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data: order, error } = await db
    .from('orders')
    .select(
      'id,total,payment_status,status,stock_released_at',
    )
    .eq('razorpay_order_id', razorpayOrderId)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: 'Could not load order.' },
      { status: 503 },
    );
  }

  if (!order) {
    return NextResponse.json(
      { error: 'Order not found.' },
      { status: 404 },
    );
  }

  // Verify the amount and currency before recording a successful payment.
  if (type !== 'payment.failed' && type !== 'order.expired') {
    if (
      payment &&
      (payment.amount !== order.total * 100 || payment.currency !== 'INR')
    ) {
      return NextResponse.json(
        { error: 'Payment amount mismatch.' },
        { status: 400 },
      );
    }

    if (
      !payment &&
      (orderEntity?.amount_paid !== order.total * 100 ||
        orderEntity?.currency !== 'INR')
    ) {
      return NextResponse.json(
        { error: 'Payment amount mismatch.' },
        { status: 400 },
      );
    }
  }

  // Duplicate successful event: recover a shipment if payment is already
  // recorded but shipment creation has not completed.
  if (order.payment_status === 'PAID') {
    if (
      type !== 'payment.failed' &&
      type !== 'order.expired' &&
      order.status !== 'REFUND_PENDING' &&
      !order.stock_released_at
    ) {
      await createShipmentSafely(order.id);
    }

    return NextResponse.json({ received: true, duplicate: true });
  }

  if (type === 'order.expired') {
    // Only terminal order expiration releases the stock reservation.
    const { data: released, error: releaseError } = await db.rpc(
      'release_checkout_stock',
      {
        p_order_id: order.id,
        p_terminal_expired: true,
      },
    );

    if (releaseError) {
      return NextResponse.json(
        { error: 'Could not release expired checkout reservation.' },
        { status: 503 },
      );
    }

    return NextResponse.json({
      received: true,
      duplicate: !released,
    });
  }

  if (type === 'payment.failed') {
    const { data: changed, error: updateError } = await db
      .from('orders')
      .update({ payment_status: 'FAILED' })
      .eq('id', order.id)
      .eq('status', 'PAYMENT_PENDING')
      .in('payment_status', ['PENDING', 'FAILED'])
      .select('id')
      .maybeSingle();

    if (updateError) {
      return NextResponse.json(
        { error: 'Could not apply payment event.' },
        { status: 503 },
      );
    }

    return NextResponse.json({
      received: true,
      duplicate: !changed,
    });
  }

  const wasReleased = Boolean(order.stock_released_at);

  let update = db
    .from('orders')
    .update({
      payment_status: 'PAID',
      status: wasReleased ? 'REFUND_PENDING' : 'CONFIRMED',
      ...(paymentId ? { razorpay_payment_id: paymentId } : {}),
    })
    .eq('id', order.id)
    .in('payment_status', ['PENDING', 'FAILED']);

  update = wasReleased
    ? update.not('stock_released_at', 'is', null)
    : update.is('stock_released_at', null);

  const { data: changed, error: updateError } = await update
    .select('id')
    .maybeSingle();

  if (updateError) {
    return NextResponse.json(
      { error: 'Could not apply payment event.' },
      { status: 503 },
    );
  }

  if (!changed && !wasReleased) {
    const { data: latest, error: latestError } = await db
      .from('orders')
      .select('payment_status,status,stock_released_at')
      .eq('id', order.id)
      .maybeSingle();

    if (latestError) {
      return NextResponse.json(
        { error: 'Could not reconcile payment event.' },
        { status: 503 },
      );
    }

    if (latest?.payment_status !== 'PAID' && latest?.stock_released_at) {
      const { error: refundError } = await db
        .from('orders')
        .update({
          payment_status: 'PAID',
          status: 'REFUND_PENDING',
          ...(paymentId ? { razorpay_payment_id: paymentId } : {}),
        })
        .eq('id', order.id)
        .in('payment_status', ['PENDING', 'FAILED'])
        .not('stock_released_at', 'is', null);

      if (refundError) {
        return NextResponse.json(
          { error: 'Could not reconcile late payment.' },
          { status: 503 },
        );
      }

      return NextResponse.json({
        received: true,
        refundPending: true,
      });
    }
  }

  // Re-read the final state before shipping. This handles races between
  // payment capture and checkout stock expiration/release.
  const { data: finalOrder, error: finalOrderError } = await db
    .from('orders')
    .select('payment_status,status,stock_released_at')
    .eq('id', order.id)
    .maybeSingle();

  if (finalOrderError || !finalOrder) {
    return NextResponse.json(
      { error: 'Could not confirm final order status.' },
      { status: 503 },
    );
  }

  const canShip =
    finalOrder.payment_status === 'PAID' &&
    finalOrder.status !== 'REFUND_PENDING' &&
    !finalOrder.stock_released_at;

  if (canShip) {
    await createShipmentSafely(order.id);
  }

  return NextResponse.json({
    received: true,
    duplicate: !changed,
    ...(finalOrder.status === 'REFUND_PENDING' ||
    finalOrder.stock_released_at
      ? { refundPending: true }
      : {}),
  });
}
