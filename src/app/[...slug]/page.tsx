import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cart, Catalog, Checkout, ProductDetail } from "@/components/store";
import { getProductBySlug, listProducts } from "@/lib/product-data";
export const dynamic = "force-dynamic";

const pages: Record<string, { title: string; body: React.ReactNode }> = {
 about: {
  title: "A little more about us",
  body: (
    <>
      <p>
        At Pickle Fusion, we believe a great pickle should do more than add
        spice — it should bring a whole meal to life.
      </p>

      <p>
        Inspired by homemade traditions and bold Indian flavours, every jar
        is made with care, rich spices, and plenty of character.
      </p>

      <p>
        <strong>Authentic Homemade Taste in Every Bite.</strong>
      </p>
    </>
  ),
},
  contact: {
    title: "Say hello",
    body: (
      <>
        <p>
          Questions about a pickle or your order? We’d be happy to hear from
          you.
        </p>
        <a className="button primary" href="https://wa.me/918885851441">
          Chat on WhatsApp
        </a>
        <p>Pickle Fusion · Vijayawada, Andhra Pradesh</p>
      </>
    ),
  },
  "food-safety": {
    title: "Food safety & registration",
    body: (
      <>
        <p>
          Pickle Fusion is a homemade pickle business based in Vijayawada,
          Andhra Pradesh. We want customers to be able to review the food
          business registration details before ordering.
        </p>
        <dl className="facts">
          <dt>Business</dt>
          <dd>Pickle Fusion</dd>
          <dt>Location</dt>
          <dd>Vijayawada, Andhra Pradesh, India</dd>
          <dt>Products</dt>
          <dd>Homemade non-vegetarian and Gongura pickles</dd>
          <dt>FSSAI registration / licence number</dt>
          <dd>20125132001191</dd>
        </dl>
        <div className="licence-actions">
          <a className="button primary" href="/fssai-registration.pdf" target="_blank" rel="noreferrer">
            View food licence PDF ↗
          </a>
        
        </div>
      </>
    ),
  },
  "shipping-policy": {
    title: "Shipping information",
    body: (
      <p>
        Shipping options and charges are not yet provided by the business.
        Please contact us before ordering to confirm delivery details.
      </p>
    ),
  },
  "refund-policy": {
    title: "Refund information",
    body: (
      <p>
        Refund and cancellation terms are awaiting confirmation by the business.
        Please contact us before placing an order.
      </p>
    ),
  },
  "privacy-policy": {
    title: "Privacy",
    body: (
      <p>
        This page needs a business-approved privacy policy before customer data
        collection is enabled.
      </p>
    ),
  },
  terms: {
    title: "Terms & conditions",
    body: (
      <p>
        Terms are awaiting review and approval by the business. Online checkout
        is currently unavailable.
      </p>
    ),
  },
  faq: {
    title: "Frequently asked questions",
    body: (
      <p>
        For product and ordering questions, please contact Pickle Fusion on
        WhatsApp.
      </p>
    ),
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (slug[0] === "products" && slug[1]) {
    const product = await getProductBySlug(slug[1]);
    if (product)
      return {
        title: `${product.name} | Pickle Fusion`,
        description: `${product.name} from Pickle Fusion. Where Spice Meets Bite.`,
        alternates: process.env.NEXT_PUBLIC_SITE_URL
          ? { canonical: `/products/${product.slug}` }
          : undefined,
        openGraph: {
          type: "website",
          title: `${product.name} | Pickle Fusion`,
          description: `${product.name} from Pickle Fusion.`,
        },
      };
  }
  return {};
}

export default async function Route({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const path = slug.join("/");
  if (slug[0] === "products" && slug[1]) {
    const product = await getProductBySlug(slug[1]);
    if (!product) notFound();
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
    const structuredData = {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      brand: { "@type": "Brand", name: "Pickle Fusion" },
      category: product.category,
      offers: product.variants.map((variant) => ({
        "@type": "Offer",
        priceCurrency: "INR",
        price: variant.price,
        name: variant.weight,
        ...(siteUrl ? { url: `${siteUrl}/products/${product.slug}` } : {}),
      })),
    };
    const breadcrumb = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Home",
          item: siteUrl || "/",
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "Shop",
          item: siteUrl ? `${siteUrl}/shop` : "/shop",
        },
        {
          "@type": "ListItem",
          position: 3,
          name: product.name,
          item: siteUrl
            ? `${siteUrl}/products/${product.slug}`
            : `/products/${product.slug}`,
        },
      ],
    };
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(breadcrumb).replace(/</g, "\\u003c"),
          }}
        />
        <ProductDetail product={product} />
      </>
    );
  }
  if (path === "shop")
    return (
      <main className="wrap page">
        <p className="eyebrow">THE PICKLE MENU</p>
        <h1>Shop all pickles</h1>
        <Catalog products={await listProducts()} />
      </main>
    );
  if (path === "cart") return <Cart products={await listProducts()} />;
  if (path === "checkout") return <Checkout products={await listProducts()} />;
  if (path.startsWith("categories/")) {
    const category =
      slug[1] === "gongura-pickles"
        ? "Gongura Pickles"
        : slug[1] === "regular-pickles"
          ? "Regular Pickles"
          : null;
    if (category)
      return (
        <main className="wrap page">
          <p className="eyebrow">PICKLE FUSION</p>
          <h1>{category}</h1>
          <Catalog products={await listProducts({ category })} />
        </main>
      );
  }
  const page = pages[path];
  if (page)
    return (
      <main className="wrap page prose">
        <p className="eyebrow">PICKLE FUSION</p>
        <h1>{page.title}</h1>
        {page.body}
      </main>
    );
  notFound();
}
