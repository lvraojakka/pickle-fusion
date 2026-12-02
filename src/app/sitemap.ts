
import type { MetadataRoute } from "next";
import { listProducts, listCategories } from "@/lib/product-data";

export const dynamic = "force-dynamic";

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.picklefusion.in"
).replace(/\/+$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([
    listProducts(),
    listCategories(),
  ]);

  // Static website pages
  const fixedPages: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteUrl}/shop`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/categories`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/about`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/contact`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/food-safety`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/faq`,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: `${siteUrl}/shipping-policy`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/refund-policy`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/privacy-policy`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/terms`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];

  // Dynamic category pages
  const categoryPages: MetadataRoute.Sitemap = categories
    .filter((category) => category.slug?.trim())
    .map((category) => ({
      url: `${siteUrl}/categories/${category.slug.trim()}`,
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  // Dynamic product pages
  const productPages: MetadataRoute.Sitemap = products
    .filter((product) => product.slug?.trim())
    .map((product) => ({
      url: `${siteUrl}/products/${product.slug.trim()}`,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

  // Remove duplicate URLs
  const allPages = [
    ...fixedPages,
    ...categoryPages,
    ...productPages,
  ];

  const uniquePages = Array.from(
    new Map(allPages.map((page) => [page.url, page])).values(),
  );

  return uniquePages;
}
