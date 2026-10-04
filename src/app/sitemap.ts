import type { MetadataRoute } from 'next';
import { listProducts } from '@/lib/product-data';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const fixed = ['', '/shop', '/categories/regular-pickles', '/categories/gongura-pickles', '/food-safety', '/about', '/contact'].map((path) => ({ url: `${base}${path}`, changeFrequency: path === '' ? 'weekly' as const : 'monthly' as const }));
  const products = await listProducts();
  return [...fixed, ...products.map((product) => ({ url: `${base}/products/${product.slug}`, changeFrequency: 'monthly' as const }))];
}
