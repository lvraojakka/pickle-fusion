import { createHmac, timingSafeEqual, randomBytes } from 'node:crypto';

export function verifyRazorpayPaymentSignature(orderId: string, paymentId: string, signature: string, secret: string): boolean {
  if (!orderId || !paymentId || !signature || !secret || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest();
  const supplied = Buffer.from(signature, 'hex');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export function verifyRazorpayWebhookSignature(rawBody: string, signature: string, secret: string): boolean {
  if (!rawBody || !signature || !secret || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest();
  const supplied = Buffer.from(signature, 'hex');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export function signOrderAccess(orderId: string, secret: string, expiresAt = Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 30): string {
  const payload = `${orderId}.${expiresAt}`;
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${Buffer.from(payload).toString('base64url')}.${signature}`;
}

export function verifyOrderAccess(token: string, orderId: string, secret: string, now = Math.floor(Date.now() / 1000)): boolean {
  const [encoded, signature, extra] = token.split('.');
  if (!encoded || !signature || extra || !secret) return false;
  let payload: string;
  try { payload = Buffer.from(encoded, 'base64url').toString(); } catch { return false; }
  const [tokenOrderId, expiry, trailing] = payload.split('.');
  if (trailing || tokenOrderId !== orderId || !/^\d+$/.test(expiry ?? '') || Number(expiry) < now) return false;
  const expected = createHmac('sha256', secret).update(payload).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(signature, 'base64url'); } catch { return false; }
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

export const randomOrderNumber = () => `PF-${Date.now().toString(36).toUpperCase()}-${randomBytes(4).toString('hex').toUpperCase()}`;
