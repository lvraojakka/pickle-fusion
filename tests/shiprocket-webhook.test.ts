import { beforeEach, describe, expect, it, vi } from 'vitest';

const { createClientMock, maybeSingleMock, eqMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  maybeSingleMock: vi.fn(),
  eqMock: vi.fn(),
}));

vi.mock('@supabase/supabase-js', () => ({ createClient: createClientMock }));

import { NextRequest } from 'next/server';
import { POST } from '../src/app/api/webhooks/shiprocket/route';
import { mapShiprocketStatus } from '../src/lib/shiprocket-status';

function webhook(body: unknown, key = 'hook-secret') {
  return new NextRequest('https://store.test/api/webhooks/shiprocket', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': key },
    body: JSON.stringify(body),
  });
}

describe('Shiprocket tracking webhook', () => {
  beforeEach(() => {
    vi.stubEnv('SHIPROCKET_WEBHOOK_SECRET', 'hook-secret');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://db.test');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-key');
    maybeSingleMock.mockReset().mockResolvedValue({ data: { id: 'order-uuid' }, error: null });
    eqMock.mockReset().mockReturnThis();
    createClientMock.mockReset().mockReturnValue({
      from: () => ({
        update: (values: unknown) => {
          (globalThis as typeof globalThis & { lastShipmentUpdate?: unknown }).lastShipmentUpdate = values;
          return { eq: eqMock, select: () => ({ maybeSingle: maybeSingleMock }) };
        },
      }),
    });
  });

  it('maps supported delivery events into the database enum', () => {
    expect(mapShiprocketStatus('Out for Delivery')).toBe('OUT_FOR_DELIVERY');
    expect(mapShiprocketStatus('In Transit')).toBe('IN_TRANSIT');
    expect(mapShiprocketStatus('Delivered')).toBe('DELIVERED');
    expect(mapShiprocketStatus('RTO Initiated')).toBeNull();
  });

  it('requires the configured x-api-key before using service credentials', async () => {
    const response = await POST(webhook({ order_id: 'PF-1', current_status: 'Delivered' }, 'wrong') as never);
    expect(response.status).toBe(401);
    expect(createClientMock).not.toHaveBeenCalled();
  });

  it('updates shipping metadata by merchant order number for authenticated events', async () => {
    const response = await POST(webhook({ order_id: 'PF-1', shipment_id: 456, awb: 'AWB1234', courier_name: 'Courier X', current_status: 'In Transit' }) as never);
    expect(response.status).toBe(200);
    expect(eqMock).toHaveBeenCalledWith('order_number', 'PF-1');
    expect((globalThis as typeof globalThis & { lastShipmentUpdate?: Record<string, unknown> }).lastShipmentUpdate).toEqual({
      shipping_status: 'IN_TRANSIT', shipment_id: '456', awb: 'AWB1234', courier: 'Courier X',
    });
    expect(createClientMock).toHaveBeenCalledWith('https://db.test', 'service-key', expect.any(Object));
  });
});
