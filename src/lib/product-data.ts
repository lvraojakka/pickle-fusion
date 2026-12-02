import "server-only";

import type { Product } from "./catalog";
import { getSupabaseServerClient } from "./supabase/supabase-server";

type VariantRow = {
  weight: string;
  price: number;
  is_active: boolean;
  stock_quantity: number | null;
};

type ProductRow = {
  name: string;
  slug: string;
  short_description: string | null;
  description: string | null;
  ingredients: string | null;
  storage_instructions: string | null;
  shelf_life: string | null;
  image_url: string | null;
  food_type: "veg" | "non_veg";
  categories: { name: string } | { name: string }[] | null;
  product_variants: VariantRow[] | null;
};
export type Category = {
  name: string;
  slug: string;
};

function categoryName(value: ProductRow["categories"]): string {
  return Array.isArray(value)
    ? value[0]?.name ?? ""
    : value?.name ?? "";
}

function toProduct(row: ProductRow): Product {
  return {
    name: row.name,
    slug: row.slug,
    category: categoryName(row.categories),
    foodType: row.food_type,
    shortDescription: row.short_description,
    description: row.description,
    ingredients: row.ingredients,
    storageInstructions: row.storage_instructions,
    shelfLife: row.shelf_life,
    imageUrl: row.image_url,
    variants: (row.product_variants ?? [])
      .filter((variant) => variant.is_active)
      .map(({ weight, price, stock_quantity }) => ({
        weight,
        price,
        stock_quantity,
      }))
      .sort(
        (a, b) =>
          ["250g", "500g", "1kg"].indexOf(a.weight) -
          ["250g", "500g", "1kg"].indexOf(b.weight),
      ),
  };
}

const PRODUCT_SELECT =
  "name,slug,food_type,short_description,description,ingredients,storage_instructions,shelf_life,image_url,categories!inner(name),product_variants(weight,price,is_active,stock_quantity)";

/** Fetch active products and their active variants from Supabase. */
export async function listProducts(
  options: { category?: string } = {},
): Promise<Product[]> {
  const supabase = getSupabaseServerClient();

  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  let query = supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_active", true);

  if (options.category) {
    query = query.eq("categories.name", options.category);
  }

  const { data, error } = await query.order("name");

  if (error) {
    throw new Error(`Could not load products: ${error.message}`);
  }

  return ((data ?? []) as unknown as ProductRow[])
    .map(toProduct)
    .filter((product) => product.variants.length > 0);
}

/** Fetch a single active product and its active variants from Supabase. */
export async function getProductBySlug(
  slug: string,
): Promise<Product | null> {
  const supabase = getSupabaseServerClient();

  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_active", true)
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error(`Could not load product: ${error.message}`);
  }

  if (!data) {
    return null;
  }

  const product = toProduct(data as unknown as ProductRow);

  return product.variants.length > 0 ? product : null;
}



/** Fetch categories that contain active products with active variants. */
export async function listCategories(): Promise<Category[]> {
  const [categories, products] = await Promise.all([
    (async () => {
      const supabase = getSupabaseServerClient();

      if (!supabase) {
        throw new Error("Supabase is not configured.");
      }

      const { data, error } = await supabase
        .from("categories")
        .select("name,slug")
        .order("name");

      if (error) {
        throw new Error(`Could not load categories: ${error.message}`);
      }

      return data ?? [];
    })(),
    listProducts(),
  ]);

  const activeCategoryNames = new Set(
    products
      .map((product) => product.category.trim().toLowerCase())
      .filter(Boolean)
  );

  return categories
    .filter((category) =>
      activeCategoryNames.has(category.name.trim().toLowerCase())
    )
    .map((category) => ({
      name: category.name,
      slug: category.slug,
    }));
}
