export type Product = {
  name: string;
  slug: string;
  category: string;
  imageUrl?: string | null;
  variants: {
    weight: string;
    price: number;
    stock_quantity: number | null;
  }[];
};

export const money = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);
