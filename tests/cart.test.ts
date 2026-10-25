
import { describe, expect, it } from "vitest";
import type { Product } from "../src/lib/catalog";
import { addCartLine, cartSubtotal } from "../src/lib/cart";

const products: Product[] = [
  {
    name: "Prawns Pickle",
    slug: "prawns",
    category: "Seafood",
    foodType: "non_veg",
    variants: [
      { weight: "250g", price: 375, stock_quantity: 20 },
      { weight: "500g", price: 750, stock_quantity: 20 },
    ],
  },
  {
    name: "Gongura Prawns",
    slug: "gongura-prawns",
    category: "Seafood",
    foodType: "non_veg",
    variants: [
      { weight: "250g", price: 400, stock_quantity: 20 },
      { weight: "500g", price: 800, stock_quantity: 20 },
      { weight: "1kg", price: 1600, stock_quantity: 20 },
    ],
  },
  {
    name: "Mutton Boneless",
    slug: "mutton-boneless",
    category: "Meat",
    foodType: "non_veg",
    variants: [
      { weight: "250g", price: 625, stock_quantity: 20 },
      { weight: "500g", price: 1250, stock_quantity: 20 },
      { weight: "1kg", price: 2500, stock_quantity: 20 },
    ],
  },
];

describe("Pickle Fusion cart", () => {
  it("calculates subtotal using variant prices", () => {
    const lines = [
      { slug: "prawns", weight: "250g", qty: 3 },
    ];

    expect(cartSubtotal(lines, products)).toBe(1125);
  });

  it("merges duplicate variants", () => {
    const first = addCartLine(
      [],
      { slug: "prawns", weight: "250g", qty: 2 },
      products,
    );

    const combined = addCartLine(
      first,
      { slug: "prawns", weight: "250g", qty: 1 },
      products,
    );

    expect(combined).toEqual([
      { slug: "prawns", weight: "250g", qty: 3 },
    ]);
    expect(cartSubtotal(combined, products)).toBe(1125);
  });

  it("uses the supplied variant prices", () => {
    expect(
      products.find((p) => p.slug === "gongura-prawns")
        ?.variants.map((v) => v.price),
    ).toEqual([400, 800, 1600]);

    expect(
      products.find((p) => p.slug === "mutton-boneless")
        ?.variants.map((v) => v.price),
    ).toEqual([625, 1250, 2500]);
  });

  it("rejects unknown products, variants, and invalid quantities", () => {
    expect(
      addCartLine(
        [],
        { slug: "unknown", weight: "1kg", qty: 1 },
        products,
      ),
    ).toEqual([]);

    expect(
      addCartLine(
        [],
        { slug: "prawns", weight: "2kg", qty: 1 },
        products,
      ),
    ).toEqual([]);

    expect(
      addCartLine(
        [],
        { slug: "prawns", weight: "250g", qty: 0 },
        products,
      ),
    ).toEqual([]);

    expect(
      cartSubtotal(
        [{ slug: "prawns", weight: "250g", qty: -1 }],
        products,
      ),
    ).toBe(0);
  });
});
