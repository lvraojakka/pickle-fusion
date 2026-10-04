import { describe, expect, it } from 'vitest';
import { addCartLine, cartSubtotal } from '../src/lib/cart';
import { products } from '../src/lib/catalog';

describe('Pickle Fusion catalogue and cart', () => {
  it('contains exactly the ten supplied products and supplied variant prices', () => {
    expect(products).toHaveLength(10);
    expect(products.find((p) => p.slug === 'gongura-prawns')?.variants.map((v) => v.price)).toEqual([400, 800, 1600]);
    expect(products.find((p) => p.slug === 'mutton-boneless')?.variants.map((v) => v.price)).toEqual([625, 1250, 2500]);
  });

  it('merges duplicate variants and calculates subtotal', () => {
    const first = addCartLine([], { slug: 'prawns', weight: '250g', qty: 2 });
    const combined = addCartLine(first, { slug: 'prawns', weight: '250g', qty: 1 });
    expect(combined).toEqual([{ slug: 'prawns', weight: '250g', qty: 3 }]);
    expect(cartSubtotal(combined)).toBe(1125);
  });

  it('ignores unknown products, variants, and invalid quantities', () => {
    expect(addCartLine([], { slug: 'unknown', weight: '1kg', qty: 1 })).toEqual([]);
    expect(addCartLine([], { slug: 'prawns', weight: '2kg', qty: 1 })).toEqual([]);
    expect(addCartLine([], { slug: 'prawns', weight: '250g', qty: 0 })).toEqual([]);
    expect(cartSubtotal([{ slug: 'prawns', weight: '250g', qty: -1 }])).toBe(0);
  });
});
