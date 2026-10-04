import { describe, expect, it } from 'vitest';
import { createHmac } from 'node:crypto';
import { signOrderAccess, verifyOrderAccess, verifyRazorpayPaymentSignature, verifyRazorpayWebhookSignature } from '../src/lib/payments/crypto';
import { checkoutFingerprint, clientAddressForRateLimit, isValidIdempotencyKey, parseCheckoutInput, priceCheckout } from '../src/lib/payments/checkout';

describe('payment signatures and access tokens', () => {
  it('verifies payment and webhook signatures while rejecting altered data', () => {
    const secret = 'test-secret';
    const signature = createHmac('sha256', secret).update('order_123|pay_456').digest('hex');
    expect(verifyRazorpayPaymentSignature('order_123', 'pay_456', signature, secret)).toBe(true);
    expect(verifyRazorpayPaymentSignature('order_123', 'pay_other', signature, secret)).toBe(false);
    const raw = '{"event":"payment.captured"}';
    const webhook = createHmac('sha256', secret).update(raw).digest('hex');
    expect(verifyRazorpayWebhookSignature(raw, webhook, secret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(raw + ' ', webhook, secret)).toBe(false);
  });

  it('binds expiring order access tokens to one order', () => {
    const access = signOrderAccess('order-1', 'secret', 2000);
    expect(verifyOrderAccess(access, 'order-1', 'secret', 1999)).toBe(true);
    expect(verifyOrderAccess(access, 'order-2', 'secret', 1999)).toBe(false);
    expect(verifyOrderAccess(access, 'order-1', 'secret', 2001)).toBe(false);
  });
});

describe('server-side checkout data', () => {
  it('validates delivery details and bounded quantities', () => {
    const input = parseCheckoutInput({ items: [{ slug: 'chicken-boneless', weight: '250g', quantity: 2 }], customer: { fullName: 'Amani', phone: '8885851441' }, address: { line1: '12 Market Road', city: 'Vijayawada', state: 'Andhra Pradesh', pincode: '520001' } });
    expect(input?.items[0].quantity).toBe(2);
    expect(parseCheckoutInput({ ...input, items: [{ slug: 'chicken-boneless', weight: '250g', quantity: 51 }] })).toBeNull();
  });

  it('prices exclusively from active database variants', () => {
    const variant = { id: 'variant', weight: '250g', price: 225, is_active: true, products: { slug: 'chicken-boneless', name: 'Chicken Boneless', is_active: true } };
    expect(priceCheckout([{ slug: 'chicken-boneless', weight: '250g', quantity: 3 }], [variant])?.[0].lineTotal).toBe(675);
    expect(priceCheckout([{ slug: 'chicken-boneless', weight: '250g', quantity: 3 }], [{ ...variant, is_active: false }])).toBeNull();
    expect(priceCheckout([{ slug: 'chicken-boneless', weight: '1kg', quantity: 1 }], [variant])).toBeNull();
  });

  it('binds idempotency to normalized PII and cart data', () => {
    const input = parseCheckoutInput({ items: [{ slug: 'chicken-boneless', weight: '250g', quantity: 2 }], customer: { fullName: 'Amani', phone: '8885851441' }, address: { line1: '12 Market Road', city: 'Vijayawada', state: 'Andhra Pradesh', pincode: '520001' } })!;
    expect(isValidIdempotencyKey('0f8fad5b-d9cb-469f-a165-70867728950e')).toBe(true);
    expect(isValidIdempotencyKey('not-a-uuid')).toBe(false);
    expect(checkoutFingerprint(input)).toBe(checkoutFingerprint(parseCheckoutInput({ ...input, ignoredClientTotal: 999999 })!));
    expect(checkoutFingerprint(input)).not.toBe(checkoutFingerprint({ ...input, items: [{ ...input.items[0], quantity: 3 }] }));
  });

  it('uses the nearest forwarded proxy hop for rate-limit identity', () => {
    expect(clientAddressForRateLimit(null, 'spoofed, 203.0.113.9')).toBe('203.0.113.9');
    expect(clientAddressForRateLimit('2001:db8::1', 'spoofed')).toBe('2001:db8::1');
    expect(clientAddressForRateLimit(null, null)).toBe('unknown');
  });
});
