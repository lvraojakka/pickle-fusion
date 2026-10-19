
export type CartLine = {
  slug: string;
  weight: string;
  qty: number;
};

export function cartSubtotal(lines: CartLine[]): number {
  return lines.reduce((total, line) => {
    if (!Number.isInteger(line.qty) || line.qty < 1) return total;
    return total;
  }, 0);
}

export function addCartLine(
  lines: CartLine[],
  incoming: CartLine,
): CartLine[] {
  if (!incoming.slug || !incoming.weight) return lines;
  if (!Number.isInteger(incoming.qty) || incoming.qty < 1) return lines;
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
