import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifyOrderAccess } from '@/lib/payments/crypto';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest, context: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await context.params;
  const secret = process.env.ORDER_ACCESS_SECRET || process.env.RAZORPAY_KEY_SECRET;
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 }); }
  const token = body && typeof body === 'object' && typeof (body as Record<string, unknown>).accessToken === 'string'
    ? (body as Record<string, string>).accessToken : '';
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || !url || !serviceKey) return NextResponse.json({ error: 'Order tracking is not configured.' }, { status: 503 });
  if (!/^[0-9a-f-]{36}$/i.test(orderId) || !verifyOrderAccess(token, orderId, secret)) return NextResponse.json({ error: 'Order access denied.' }, { status: 403 });
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await db.from('orders').select('order_number,status,payment_status,shipping_status,created_at,total').eq('id', orderId).maybeSingle();
  if (error) return NextResponse.json({ error: 'Could not load order status.' }, { status: 503 });
  if (!data) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } });
}
