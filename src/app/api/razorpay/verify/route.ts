
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  verifyRazorpayPaymentSignature,
  verifyOrderAccess,
} from '@/lib/payments/crypto';
import { createOrderShipment } from '@/lib/shipping/create-order-shipment';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const noStoreHeaders = {
  'Cache-Control': 'no-store',
};

async function createShipmentSafely(orderId: string): Promise<void> {
  try {
    await createOrderShipment(orderId);
  } catch (error) {
    // Payment is already verified. A shipping failure must not turn it
    // into a payment failure. Log the issue for server-side investigation.
    console.error(
      '[Shiprocket] Shipment creation failed for order:',
      orderId,
      error instanceof Error ? error.message : 'Unknown error',
    );
  }
}

export async function POST(request: NextRequest) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  const accessSecret = process.env.ORDER_ACCESS_SECRET || secret;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!secret || !accessSecret || !url || !serviceKey) {
    return NextResponse.json(
      { error: 'Payment verification is not configured.' },
      { status: 503 },
    );
  }

  let body: Record<string, unknown>;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid request body.' },
      { status: 400 },
    );
  }

  const orderId = typeof body.orderId === 'string' ? body.orderId : '';
  const paymentId = typeof body.paymentId === 'string' ? body.paymentId : '';
  const razorpayOrderId =
    typeof body.razorpayOrderId === 'string' ? body.razorpayOrderId : '';
  const signature = typeof body.signature === 'string' ? body.signature : '';
  const token = typeof body.accessToken === 'string' ? body.accessToken : '';

  if (
    !/^[0-9a-f-]{36}$/i.test(orderId) ||
    !/^pay_[A-Za-z0-9]+$/.test(paymentId) ||
    !/^order_[A-Za-z0-9]+$/.test(razorpayOrderId) ||
    !verifyOrderAccess(token, orderId, accessSecret) ||
    !verifyRazorpayPaymentSignature(
      razorpayOrderId,
      paymentId,
      signature,
      secret,
    )
  ) {
    return NextResponse.json(
      { error: 'Payment verification failed.' },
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
      'id,order_number,total,razorpay_order_id,payment_status,stock_released_at',
    )
    .eq('id', orderId)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: 'Could not verify order.' },
      { status: 503 },
    );
  }

  if (!order || order.razorpay_order_id !== razorpayOrderId) {
    return NextResponse.json(
      { error: 'Order not found.' },
      { status: 404 },
    );
  }

  // Duplicate verification: retry shipment creation safely for paid orders.
  // The shipment helper's database claim prevents concurrent duplicate creation.
  if (order.payment_status === 'PAID') {
    if (!order.stock_released_at) {
      await createShipmentSafely(orderId);
    }

    const { data: latest } = await db
      .from('orders')
      .select('status,payment_status,stock_released_at')
      .eq('id', orderId)
      .maybeSingle();

    const status =
      latest?.status === 'REFUND_PENDING' || latest?.stock_released_at
        ? 'REFUND_PENDING'
        : 'PAID';

    return NextResponse.json(
      {
        orderId,
        orderNumber: order.order_number,
        status,
      },
      { headers: noStoreHeaders },
    );
  }

  const released = Boolean(order.stock_released_at);

  let update = db
    .from('orders')
    .update({
      razorpay_payment_id: paymentId,
      payment_status: 'PAID',
      status: released ? 'REFUND_PENDING' : 'CONFIRMED',
    })
    .eq('id', orderId)
    .eq('razorpay_order_id', razorpayOrderId)
    .in('payment_status', ['PENDING', 'FAILED']);

  update = released
    ? update.not('stock_released_at', 'is', null)
    : update.is('stock_released_at', null);

  const { data: updated, error: updateError } = await update
    .select('id')
    .maybeSingle();

  if (updateError) {
    return NextResponse.json(
      { error: 'Could not record payment.' },
      { status: 503 },
    );
  }

  if (!updated) {
    const { data: latest } = await db
      .from('orders')
      .select('payment_status,order_number,stock_released_at')
      .eq('id', orderId)
      .maybeSingle();

    if (latest?.stock_released_at) {
      const { error: reconcileError } = await db
        .from('orders')
        .update({
          payment_status: 'PAID',
          status: 'REFUND_PENDING',
          razorpay_payment_id: paymentId,
        })
        .eq('id', orderId)
        .in('payment_status', ['PENDING', 'FAILED'])
        .not('stock_released_at', 'is', null);

      if (reconcileError) {
        return NextResponse.json(
          { error: 'Could not reconcile late payment.' },
          { status: 503 },
        );
      }

      return NextResponse.json(
        {
          orderId,
          orderNumber: order.order_number,
          status: 'REFUND_PENDING',
        },
        { headers: noStoreHeaders },
      );
    }

    if (latest?.payment_status !== 'PAID') {
      return NextResponse.json(
        {
          error:
            'Payment state changed. Contact support if your account was charged.',
        },
        { status: 409 },
      );
    }
  } else if (!released) {
    // Recheck stock release after updating payment to handle a race with expiry.
    const { data: latest } = await db
      .from('orders')
      .select('payment_status,stock_released_at')
      .eq('id', orderId)
      .maybeSingle();

    if (latest?.stock_released_at) {
      const { error: reconcileError } = await db
        .from('orders')
        .update({
          payment_status: 'PAID',
          status: 'REFUND_PENDING',
          razorpay_payment_id: paymentId,
        })
        .eq('id', orderId)
        .in('payment_status', ['PENDING', 'FAILED'])
        .not('stock_released_at', 'is', null);

      if (reconcileError) {
        return NextResponse.json(
          { error: 'Could not reconcile late payment.' },
          { status: 503 },
        );
      }

      return NextResponse.json(
        {
          orderId,
          orderNumber: order.order_number,
          status: 'REFUND_PENDING',
        },
        { headers: noStoreHeaders },
      );
    }
  }

  // Create a shipment only when payment is confirmed and stock was not released.
  const { data: finalOrder, error: finalOrderError } = await db
    .from('orders')
    .select('payment_status,status,stock_released_at')
    .eq('id', orderId)
    .maybeSingle();

  if (finalOrderError || !finalOrder) {
    return NextResponse.json(
      { error: 'Payment was recorded, but order status could not be confirmed.' },
      { status: 503 },
    );
  }

  const canShip =
    finalOrder.payment_status === 'PAID' &&
    finalOrder.status !== 'REFUND_PENDING' &&
    !finalOrder.stock_released_at;

  if (canShip) {
    await createShipmentSafely(orderId);
  }

  return NextResponse.json(
    {
      orderId,
      orderNumber: order.order_number,
      status: canShip ? 'PAID' : 'REFUND_PENDING',
    },
    { headers: noStoreHeaders },
  );
}
