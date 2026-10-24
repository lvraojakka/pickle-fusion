
import type { Product } from "./catalog";

export type CartLine = {
  slug: string;
  weight: string;
  qty: number;
};

export function addCartLine(
  lines: CartLine[],
  incoming: CartLine,
  products: Product[],
): CartLine[] {
  if (!incoming.slug || !incoming.weight) return lines;
  if (!Number.isInteger(incoming.qty) || incoming.qty < 1) return lines;

  const product = products.find((p) => p.slug === incoming.slug);
  const variant = product?.variants.find(
    (v) => v.weight === incoming.weight,
  );

  if (!variant) return lines;
  if (variant.stock_quantity !== null && variant.stock_quantity < incoming.qty) {
    return lines;
  }

  const found = lines.findIndex(
    (line) =>
      line.slug === incoming.slug &&
      line.weight === incoming.weight,
  );

  if (found < 0) return [...lines, incoming];

  return lines.map((line, index) =>
    index === found
      ? { ...line, qty: line.qty + incoming.qty }
      : line,
  );
}

export function cartSubtotal(
  lines: CartLine[],
  products: Product[],
): number {
  return lines.reduce((total, line) => {
    if (!Number.isInteger(line.qty) || line.qty < 1) return total;

    const product = products.find((p) => p.slug === line.slug);
    const variant = product?.variants.find(
      (v) => v.weight === line.weight,
    );

    if (!variant || !Number.isFinite(variant.price) || variant.price < 0) {
      return total;
    }

    return total + variant.price * line.qty;
  }, 0);
}
