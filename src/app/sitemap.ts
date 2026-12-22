import type { MetadataRoute } from "next";
import { listProducts, listCategories } from "@/lib/product-data";

export const revalidate = 3600; // Refresh every hour instead of hitting Supabase on every bot request

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.picklefusion.in"
).replace(/\/+$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([
    listProducts(),
    listCategories(),
  ]);

  const now = new Date();

  const fixedPages: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/shop`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/categories`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/food-safety`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/faq`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/shipping-policy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/refund-policy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/privacy-policy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  const categoryPages: MetadataRoute.Sitemap = categories
    .filter((category) => category.slug?.trim())
    .map((category) => ({
      url: `${siteUrl}/categories/${category.slug.trim()}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  const productPages: MetadataRoute.Sitemap = products
    .filter((product) => product.slug?.trim())
    .map((product) => {
      const updatedAt =
        "updated_at" in product && product.updated_at
          ? new Date(product.updated_at as string)
          : "created_at" in product && product.created_at
            ? new Date(product.created_at as string)
            : now;

      return {
        url: `${siteUrl}/products/${product.slug.trim()}`,
        lastModified: updatedAt,
        changeFrequency: "weekly",
        priority: 0.8,
      };
    });

  const allPages = [...fixedPages, ...categoryPages, ...productPages];

  return Array.from(
    new Map(allPages.map((page) => [page.url, page])).values(),
  );
}