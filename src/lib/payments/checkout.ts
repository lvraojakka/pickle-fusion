import { createHash } from 'node:crypto';

export type CheckoutLineInput = { slug: string; weight: string; quantity: number };
export type CustomerInput = { fullName: string; phone: string; email?: string };
export type AddressInput = { line1: string; line2?: string; area?: string; city: string; state: string; pincode: string };

const str = (v: unknown, max: number) => typeof v === 'string' ? v.trim().slice(0, max) : '';
export const isValidIdempotencyKey = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
export function clientAddressForRateLimit(realIp: string | null, forwardedFor: string | null): string {
  const valid = (value: string) => value.trim().replace(/^\[|\]$/g, '').toLowerCase();
  // x-real-ip should be supplied by the hosting edge. In proxy setups where it
  // is absent, use the final forwarded hop (the nearest proxy), never the
  // attacker-controlled first entry.
  const candidate = realIp?.trim() || forwardedFor?.split(',').at(-1)?.trim() || '';
  const ip = valid(candidate);
  return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(ip) || /^[0-9a-f:]{3,45}$/.test(ip) ? ip : 'unknown';
}
export function checkoutFingerprint(input: { items: CheckoutLineInput[]; customer: CustomerInput; address: AddressInput }): string {
  // Canonical field ordering makes equivalent validated requests hash equally.
  const normalized = {
    items: input.items.map(({ slug, weight, quantity }) => ({ slug, weight, quantity })),
    customer: { fullName: input.customer.fullName, phone: input.customer.phone, email: input.customer.email ?? null },
    address: { line1: input.address.line1, line2: input.address.line2 ?? null, area: input.address.area ?? null,
      city: input.address.city, state: input.address.state, pincode: input.address.pincode },
  };
  return createHash('sha256').update(JSON.stringify(normalized)).digest('hex');
}
export function parseCheckoutInput(value: unknown): { items: CheckoutLineInput[]; customer: CustomerInput; address: AddressInput } | null {
  if (!value || typeof value !== 'object') return null;
  const body = value as Record<string, unknown>;
  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > 30) return null;
  const items: CheckoutLineInput[] = [];
  for (const raw of body.items) {
    if (!raw || typeof raw !== 'object') return null;
    const row = raw as Record<string, unknown>;
    const slug = str(row.slug, 100), weight = str(row.weight, 8);
    const quantity = Number(row.quantity);
    if (!/^[a-z0-9-]{1,100}$/.test(slug) || !['250g', '500g', '1kg'].includes(weight) || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) return null;
    items.push({ slug, weight, quantity });
  }
  const c = body.customer && typeof body.customer === 'object' ? body.customer as Record<string, unknown> : {};
  const a = body.address && typeof body.address === 'object' ? body.address as Record<string, unknown> : {};
  const customer = { fullName: str(c.fullName, 120), phone: str(c.phone, 20).replace(/[\s()-]/g, ''), email: str(c.email, 254) || undefined };
  const address = { line1: str(a.line1, 200), line2: str(a.line2, 200) || undefined, area: str(a.area, 120) || undefined, city: str(a.city, 100), state: str(a.state, 100), pincode: str(a.pincode, 10) };
  if (customer.fullName.length < 2 || !/^\+?[0-9]{10,15}$/.test(customer.phone) || (customer.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email))) return null;
  if (address.line1.length < 3 || address.city.length < 2 || address.state.length < 2 || !/^\d{6}$/.test(address.pincode)) return null;
  return { items, customer, address };
}

export type PricedLine = CheckoutLineInput & { variantId: string; productName: string; unitPrice: number; lineTotal: number };
export function priceCheckout(lines: CheckoutLineInput[], variants: Array<{ id: string; weight: string; price: number; is_active: boolean; products: { slug: string; name: string; is_active: boolean } | { slug: string; name: string; is_active: boolean }[] | null }>): PricedLine[] | null {
  const priced: PricedLine[] = [];
  for (const line of lines) {
    const product = variants.find(v => {
      const p = Array.isArray(v.products) ? v.products[0] : v.products;
      return v.weight === line.weight && v.is_active && p?.slug === line.slug && p.is_active;
    });
    if (!product || !Number.isSafeInteger(product.price) || product.price < 1 || product.price * line.quantity > 10_000_000) return null;
    const p = Array.isArray(product.products) ? product.products[0] : product.products;
    priced.push({ ...line, variantId: product.id, productName: p!.name, unitPrice: product.price, lineTotal: product.price * line.quantity });
  }
  return priced;
}
