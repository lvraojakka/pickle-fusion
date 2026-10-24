import { createClient } from '@supabase/supabase-js';
import { timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export type ShippingStatus = 'PENDING' | 'READY_TO_SHIP' | 'SHIPPED' | 'IN_TRANSIT' | 'OUT_FOR_DELIVERY' | 'DELIVERED';

/** Convert Shiprocket's human-readable courier statuses into the store's enum. */
export function mapShiprocketStatus(value: unknown): ShippingStatus | null {
  if (typeof value !== 'string') return null;
  const status = value.trim().toUpperCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  if (!status) return null;
  if (/DELIVERED/.test(status)) return 'DELIVERED';
  if (/OUT FOR DELIVERY/.test(status)) return 'OUT_FOR_DELIVERY';
  if (/IN TRANSIT|REACHED.*(HUB|DESTINATION)|ARRIVED AT|DEPARTED FROM|INSCAN/.test(status)) return 'IN_TRANSIT';
  if (/SHIPPED|PICKED UP|PICKUP DONE|PICKUP COMPLETED|HANDED OVER/.test(status)) return 'SHIPPED';
  if (/READY TO SHIP|PICKUP SCHEDULED|AWB ASSIGNED|LABEL GENERATED/.test(status)) return 'READY_TO_SHIP';
  if (/PENDING|NEW/.test(status)) return 'PENDING';
  return null;
}

function isValidSecret(provided: string, expected: string): boolean {
  const actualBytes = Buffer.from(provided);
  const expectedBytes = Buffer.from(expected);
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function validShipmentId(value: unknown): string | undefined {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) return String(value);
  if (typeof value === 'string' && /^\d{1,20}$/.test(value) && Number(value) > 0) return value;
  return undefined;
}

function validAwb(value: unknown): string | undefined {
  return typeof value === 'string' && /^[-A-Za-z0-9]{4,40}$/.test(value) ? value : undefined;
}

export async function POST(request: NextRequest) {
  const secret = process.env.SHIPROCKET_WEBHOOK_SECRET;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || !url || !serviceKey) return NextResponse.json({ error: 'Webhook is not configured.' }, { status: 503 });
  const headerSecret = request.headers.get('x-api-key') || '';
  if (!isValidSecret(headerSecret, secret)) return NextResponse.json({ error: 'Invalid webhook token.' }, { status: 401 });

  let payload: unknown;
  try { payload = await request.json(); } catch { return NextResponse.json({ error: 'Invalid webhook body.' }, { status: 400 }); }
  if (!isRecord(payload)) return NextResponse.json({ error: 'Invalid webhook body.' }, { status: 400 });

  const status = mapShiprocketStatus(payload.current_status ?? payload.shipment_status ?? payload.status);
  if (!status) return NextResponse.json({ received: true, ignored: true });

  const shipmentId = validShipmentId(payload.shipment_id);
  const awb = validAwb(payload.awb ?? payload.awb_code);
  // For tracking webhooks, Shiprocket's `order_id` corresponds to the merchant's supplied ID.
  const merchantOrderId = typeof payload.order_id === 'string' && payload.order_id.length <= 80
    ? payload.order_id.trim()
    : '';
  if (!shipmentId && !awb && !merchantOrderId) return NextResponse.json({ error: 'Missing order or shipment reference.' }, { status: 400 });

  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  let query = db.from('orders').update({
    shipping_status: status,
    ...(shipmentId ? { shipment_id: shipmentId } : {}),
    ...(awb ? { awb } : {}),
    ...(typeof payload.courier_name === 'string' && payload.courier_name.length <= 120 ? { courier: payload.courier_name } : {}),
  });
  if (merchantOrderId) query = query.eq('order_number', merchantOrderId);
  else if (shipmentId) query = query.eq('shipment_id', shipmentId);
  else query = query.eq('awb', awb!);
  const { data, error } = await query.select('id').maybeSingle();
  if (error) return NextResponse.json({ error: 'Could not update shipment status.' }, { status: 503 });
  if (!data) return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  return NextResponse.json({ received: true });
}
