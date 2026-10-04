import { afterEach, describe, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('Shiprocket API client', () => {
  it('uses cached auth for order creation, AWB, tracking, and cancellation', async () => {
    vi.stubEnv('SHIPROCKET_EMAIL', 'api@example.test');
    vi.stubEnv('SHIPROCKET_PASSWORD', 'secret');
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ token: 'access-token' }))
      .mockResolvedValueOnce(Response.json({ order_id: 123, shipment_id: 456 }))
      .mockResolvedValueOnce(Response.json({ awb_assign_status: 1 }))
      .mockResolvedValueOnce(Response.json({ tracking_data: [] }))
      .mockResolvedValueOnce(Response.json({ message: 'Cancelled' }));
    vi.stubGlobal('fetch', fetchMock);
    const { shiprocket } = await import('../src/lib/shipping/shiprocket');

    const result = await shiprocket.createOrder({ order_id: 'PF-123', order_date: '2026-10-05 12:00', pickup_location: 'Main', billing_customer_name: 'Test Customer', billing_address: '1 Main Road', billing_city: 'Vijayawada', billing_pincode: '520001', billing_state: 'Andhra Pradesh', billing_country: 'India', billing_phone: '8885851441', shipping_is_billing: true, order_items: [{ name: 'Pickle', sku: 'P-1', units: 1, selling_price: 225 }], payment_method: 'Prepaid', sub_total: 225, length: 10, breadth: 10, height: 10, weight: 0.5 });
    await shiprocket.generateAwb(result.shipment_id);
    await shiprocket.track(result.shipment_id);
    await shiprocket.cancel([result.order_id]);

    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(fetchMock.mock.calls[0][0]).toBe('https://apiv2.shiprocket.in/v1/external/auth/login');
    expect(fetchMock.mock.calls[1][0]).toBe('https://apiv2.shiprocket.in/v1/external/orders/create/adhoc');
    expect(fetchMock.mock.calls[2][0]).toBe('https://apiv2.shiprocket.in/v1/external/courier/assign/awb');
    expect(fetchMock.mock.calls[3][0]).toBe('https://apiv2.shiprocket.in/v1/external/courier/track/shipment/456');
    expect(fetchMock.mock.calls[4][0]).toBe('https://apiv2.shiprocket.in/v1/external/orders/cancel');
    expect((fetchMock.mock.calls[1][1]?.headers as Record<string, string>).Authorization).toBe('Bearer access-token');
  });

  it('does not attempt API calls without credentials', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { shiprocket, ShippingNotConfiguredError } = await import('../src/lib/shipping/shiprocket');
    expect(shiprocket.isConfigured()).toBe(false);
    await expect(shiprocket.track(123)).rejects.toBeInstanceOf(ShippingNotConfiguredError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refreshes an unauthorized cached token once', async () => {
    vi.stubEnv('SHIPROCKET_EMAIL', 'api@example.test');
    vi.stubEnv('SHIPROCKET_PASSWORD', 'secret');
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(Response.json({ token: 'stale-token' }))
      .mockResolvedValueOnce(new Response('{}', { status: 401 }))
      .mockResolvedValueOnce(Response.json({ token: 'fresh-token' }))
      .mockResolvedValueOnce(Response.json({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    const { shiprocket } = await import('../src/lib/shipping/shiprocket');
    await expect(shiprocket.track(123)).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect((fetchMock.mock.calls[3][1]?.headers as Record<string, string>).Authorization).toBe('Bearer fresh-token');
  });
});
