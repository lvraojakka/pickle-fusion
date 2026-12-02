export type Product = {
  name: string;
  slug: string;
  category: string;
  imageUrl?: string | null;
  foodType: "veg" | "non_veg";
  shortDescription?: string | null;
  description?: string | null;
  ingredients?: string | null;
  storageInstructions?: string | null;
  shelfLife?: string | null;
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

export type RazorpayResult = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

export type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (result: RazorpayResult) => void;
  modal: { ondismiss: () => void };
  prefill: { name: string; email: string; contact: string };
  theme: { color: string };
};
