import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cart, Catalog, Checkout, ProductDetail } from "@/components/store";
import { getProductBySlug, listProducts, listCategories } from "@/lib/product-data";
import { SocialIcon } from "@/components/store";
import ContactForm from "@/components/contact-form";
import Link from "next/link";
export const dynamic = "force-dynamic";

const pages: Record<string, { title: string; body: React.ReactNode }> = {
about: {
  title: "About Us",
  body: (
    <div className="about-story">
      {/* Hero Section */}
      <section className="about-hero">
        <div className="about-hero-heading">
          <span className="about-eyebrow">OUR STORY</span>

          <h1>
            A little more
            <span>about us</span>
          </h1>

          <p className="about-tagline">
            AUTHENTIC HOMEMADE TASTE IN EVERY BITE.
          </p>
        </div>

        <div className="about-hero-content">
          <p>
            At Pickle Fusion, we believe a great pickle should do more
            than add spice — it should bring a whole meal to life.
          </p>

          <p>
            Inspired by homemade traditions and bold Indian flavours,
            every jar is made with care, rich spices, and plenty of
            character.
          </p>

          <a href="#our-journey" className="about-story-button">
            Discover our story <span>→</span>
          </a>
        </div>
      </section>

      {/* Brand Values */}
      <section className="about-values">
        <div className="about-value">
          <div className="about-value-icon green">
            <span>❧</span>
          </div>

          <div className="about-value-text">
            <h3>Homemade tradition</h3>
            <p>Time-honoured recipes, just like home.</p>
          </div>
        </div>

        <div className="about-value">
          <div className="about-value-icon rose">
            <span>🌶</span>
          </div>

          <div className="about-value-text">
            <h3>Bold Indian flavours</h3>
            <p>Authentic taste in every bite.</p>
          </div>
        </div>

        <div className="about-value">
          <div className="about-value-icon green">
            <span>♧</span>
          </div>

          <div className="about-value-text">
            <h3>Made with care</h3>
            <p>Quality ingredients, small batches.</p>
          </div>
        </div>
      </section>

      {/* Our Journey */}
      <section className="about-journey" id="our-journey">
        <span className="about-eyebrow about-eyebrow-centered">
          OUR JOURNEY
        </span>

        <h2>
          Rooted in tradition.
          <span> Made for today.</span>
        </h2>

        <div className="about-journey-content">
          <p>
            Pickle Fusion was born out of a deep love for homemade
            pickles — the kind that turn simple meals into something
            memorable.
          </p>

          <p>
            What started in our kitchen as a small batch experiment
            soon became a passion. We wanted to bring the authentic
            taste of traditional Indian pickles to more homes,
            without compromising on quality or flavour.
          </p>
        </div>

        <div className="about-timeline">
          <div className="about-timeline-item">
            <span className="about-timeline-number green">01</span>
            <h3>Classic Recipes</h3>
            <p>
              Inspired by generations
              <br />
              of homemade pickles.
            </p>
          </div>

          <div className="about-timeline-item">
            <span className="about-timeline-number rose">02</span>
            <h3>Carefully Crafted</h3>
            <p>
              Made in small batches
              <br />
              with quality ingredients.
            </p>
          </div>

          <div className="about-timeline-item">
            <span className="about-timeline-number green">03</span>
            <h3>Bringing People Together</h3>
            <p>
              Because great food
              <br />
              creates unforgettable moments.
            </p>
          </div>
        </div>
      </section>
    </div>
  ),
},

  contact: {
    title: "Let’s talk pickle.",
    body: (
      <div className="contact-page-content">
        <div className="contact-grid">
          <section className="contact-information">
            <span className="contact-eyebrow">GET IN TOUCH</span>
            <h3>Contact Information</h3>

            <a
              className="contact-detail"
              href="https://wa.me/918885851441"
              target="_blank"
              rel="noopener noreferrer"
            >
              <div className="contact-detail-icon">
                <SocialIcon name="WhatsApp" />
              </div>

              <span>
                <small>WHATSAPP</small>
                <p>Quickest way to reach us</p>
              </span>
            </a>

            <a className="contact-detail" href="mailto:support@picklefusion.in">
              <div className="contact-detail-icon">
                <SocialIcon name="Email" />
              </div>{" "}
              <span>
                <small>EMAIL</small>
                <strong>support@picklefusion.in</strong>
                <p>For orders &amp; questions</p>
              </span>
            </a>

            <div className="contact-detail">
              <div className="contact-detail-icon">
                <SocialIcon name="Location" />
              </div>{" "}
              <span>
                <small>OUR LOCATION</small>
                <strong>Vijayawada, Andhra Pradesh</strong>
                <p>Made with care in Andhra</p>
              </span>
            </div>

            <div className="contact-business-hours">
              <div className="contact-detail-icon">
                <SocialIcon name="Clock" />
              </div>{" "}
              <span>
                <small>BUSINESS HOURS</small>
                <strong>Monday – Saturday</strong>
                <strong>9:00 AM – 7:00 PM (IST)</strong>
                <p>We’re closed on Sundays.</p>
              </span>
            </div>
          </section>

          <section className="contact-form-panel">
            <span className="contact-eyebrow">SEND US A MESSAGE</span>

            <h3>Drop Us a Note</h3>

            <p className="contact-form-intro">
              We’ll do our best to respond within a few hours.
            </p>

            <ContactForm />
          </section>
        </div>
      </div>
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
          <a
            className="button primary"
            href="/fssai-registration.pdf"
            target="_blank"
            rel="noreferrer"
          >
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

    if (!product) {
      return {
        title: "Product Not Found | Pickle Fusion",
        robots: { index: false, follow: false },
      };
    }

    const title = `${product.name} | Pickle Fusion`;
    const description = `Buy ${product.name} online from Pickle Fusion. Explore authentic homemade Andhra pickles from Vijayawada, India.`;

    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL || "https://www.picklefusion.in"
    ).replace(/\/+$/, "");

    const canonical = `${siteUrl}/products/${product.slug}`;

    return {
      title: { absolute: title },
      description,
      alternates: {
        canonical,
      },
      openGraph: {
        type: "website",
        siteName: "Pickle Fusion",
        title,
        description,
        url: canonical,
        locale: "en_IN",
        ...(product.imageUrl
          ? { images: [{ url: product.imageUrl, alt: product.name }] }
          : {}),
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        ...(product.imageUrl
          ? { images: [product.imageUrl] }
          : {}),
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
    
const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.picklefusion.in"
).replace(/\/+$/, "");

const productUrl = `${siteUrl}/products/${product.slug}`;

const structuredData = {
  "@context": "https://schema.org",
  "@type": "Product",
  name: product.name,
  image: product.imageUrl ? [product.imageUrl] : undefined,
  category: product.category,
  brand: {
    "@type": "Brand",
    name: "Pickle Fusion",
  },
  url: productUrl,
  offers: product.variants.map((variant) => ({
    "@type": "Offer",
    url: productUrl,
    priceCurrency: "INR",
    price: variant.price,
    name: variant.weight,
    availability:
      variant.stock_quantity !== null && variant.stock_quantity > 0
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    itemCondition: "https://schema.org/NewCondition",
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
  if (path === "checkout") { return <Checkout products={await listProducts()} />;

}


if (path === "categories") {
  const categories = await listCategories();

  return (
    <main className="wrap page">
      <p className="eyebrow">PICKLE FUSION</p>
      <h1>Explore all categories</h1>

      {categories.length > 0 ? (
        <div className="categorytiles categorytiles-four">
          {categories.map((category, index) => (
            <Link
              href={`/categories/${category.slug}`}
              key={category.slug}
            >
              <b>{String(index + 1).padStart(2, "0")}</b>
              <span>{category.name}</span>
              <i>Explore →</i>
            </Link>
          ))}
        </div>
      ) : (
        <p>No categories available yet.</p>
      )}
    </main>
  );
}

if (path.startsWith("categories/")) {
  const categorySlug = slug[1];
  const categories = await listCategories();

  const category = categories.find(
    (item) => item.slug === categorySlug
  );

  if (category) {
    return (
      <main className="wrap page">
        <p className="eyebrow">PICKLE FUSION</p>
        <h1>{category.name}</h1>
        <Catalog
          products={await listProducts({ category: category.name })}
        />
      </main>
    );
  }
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
