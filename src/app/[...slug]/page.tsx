import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cart, Catalog, Checkout, ProductDetail } from "@/components/store";
import {
  getProductBySlug,
  listProducts,
  listCategories,
} from "@/lib/product-data";
import { SocialIcon } from "@/components/store";
import ContactForm from "@/components/contact-form";
import Link from "next/link";
export const dynamic = "force-dynamic";

const faqItems = [
  {
    question: "What is Pickle Fusion?",
    answer:
      "Pickle Fusion is an online brand specializing in authentic, homemade Andhra-style pickles and spice powders. Rooted in traditional family recipes, it offers small-batch vegetarian and non-vegetarian pickles.",
  },
  {
    question: "Where is Pickle Fusion located?",
    answer: "Pickle Fusion is based in Vijayawada, Andhra Pradesh, India.",
  },
  {
    question: "What types of pickles are available?",
    answer:
      "Pickle Fusion offers vegetarian and non-vegetarian regular pickles, Gongura specialties and traditional spice powders (podis). Regular varieties include Mango, Amla, Chicken with Bone, Chicken Boneless, Mutton with Bone, Mutton Boneless, Mutton Keema, Prawns and Crab. Gongura varieties include Gongura Chicken with bone and boneless. Spice powders include Chicken Karampodi and Flaxseeds Podi. Products are typically available in 250g, 500g and 1kg sizes, depending on the product.",
  },
  {
    question: "How can I place an order?",
    answer:
      "Browse the catalog on picklefusion.in, select your preferred pickle and available pack size, and add items to your shopping bag to proceed with checkout. You can also contact Pickle Fusion through WhatsApp to place an order.",
  },
  {
    question: "Can I order through WhatsApp?",
    answer:
      "Yes. Product pages include an Order on WhatsApp option. You can also use the website's WhatsApp chat links to discuss orders and confirm shipping details.",
  },
  {
    question: "How can I contact customer support?",
    answer:
      "Customer support is available Monday to Saturday, 9:00 AM to 7:00 PM IST, and is closed on Sundays. You can contact Pickle Fusion through WhatsApp, email at picklefusion.store@gmail.com, or the contact form on our website.",
  },
  {
    question: "Are your pickles homemade?",
    answer:
      "Yes. Pickle Fusion prepares homemade pickles in small batches in Vijayawada using traditional family recipes and fresh ingredients.",
  },
  {
    question: "How can I check food registration details?",
    answer:
      "You can view Pickle Fusion's food safety and registration details by visiting the Food Safety & Registration page, accessible through the main navigation menu and website footer.",
  },
];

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
              At Pickle Fusion, we believe a great pickle should do more than
              add spice — it should bring a whole meal to life.
            </p>

            <p>
              Inspired by homemade traditions and bold Indian flavours, every
              jar is made with care, rich spices, and plenty of character.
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
              Pickle Fusion was born out of a deep love for homemade pickles —
              the kind that turn simple meals into something memorable.
            </p>

            <p>
              What started in our kitchen as a small batch experiment soon
              became a passion. We wanted to bring the authentic taste of
              traditional Indian pickles to more homes, without compromising on
              quality or flavour.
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

            <a
              className="contact-detail"
              href="mailto:picklefusion.store@gmail.com"
            >
              <div className="contact-detail-icon">
                <SocialIcon name="Email" />
              </div>{" "}
              <span>
                <small>EMAIL</small>
                <strong>picklefusion.store@gmail.com</strong>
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
    title: "Shipping Policy",
    body: (
      <>
        <p>
          Pickle Fusion delivers orders across India. We prepare and dispatch
          orders from Vijayawada, Andhra Pradesh.
        </p>

        <h2>Shipping Coverage</h2>
        <p>
          We currently accept orders for delivery across India, subject to
          service availability at the delivery address.
        </p>

        <h2>Order Dispatch</h2>
        <p>Orders are dispatched within 1–2 days after order confirmation.</p>

        <h2>Delivery Time</h2>
        <p>
          The estimated delivery time depends on the destination and courier
          service. Please contact us for an estimated delivery timeframe before
          placing your order.
        </p>

        <h2>Shipping Charges</h2>
        <p>
          Please contact us to confirm the applicable shipping charges before
          placing your order.
        </p>

        <h2>Need Help?</h2>
        <p>For shipping questions or order updates, contact us:</p>
        <ul>
          <li>
            WhatsApp:{" "}
            <a
              href="https://wa.me/918885851441"
              target="_blank"
              rel="noreferrer"
            >
              Chat with Pickle Fusion
            </a>
          </li>
          <li>
            Email:{" "}
            <a href="mailto:picklefusion.store@gmail.com">
              picklefusion.store@gmail.com
            </a>
          </li>
        </ul>
      </>
    ),
  },

  "refund-policy": {
    title: "Refund & Replacement Policy",
    body: (
      <>
        <p>
          At Pickle Fusion, customer satisfaction is important to us. If you
          receive a damaged or incorrect order, please contact our support team.
        </p>

        <h2>Replacement Policy</h2>
        <p>
          Our stated resolution for eligible order issues is a replacement
          rather than a monetary refund.
        </p>

        <h2>Damaged Orders</h2>
        <p>
          If your order arrives damaged, contact us through WhatsApp or email
          with your order details so we can assist with a replacement.
        </p>

        <h2>Incorrect Orders</h2>
        <p>
          If you receive a product different from what you ordered, contact us
          with your order details. We will assist with a replacement.
        </p>

        <h2>How to Contact Us</h2>
        <ul>
          <li>
            WhatsApp:{" "}
            <a
              href="https://wa.me/918885851441"
              target="_blank"
              rel="noreferrer"
            >
              Chat with Pickle Fusion
            </a>
          </li>
          <li>
            Email:{" "}
            <a href="mailto:picklefusion.store@gmail.com">
              picklefusion.store@gmail.com
            </a>
          </li>
        </ul>

        <p>
          Please contact us as soon as possible after receiving an order if
          there is a problem.
        </p>
      </>
    ),
  },

  "privacy-policy": {
    title: "Privacy Policy",
    body: (
      <>
        <p>
          Pickle Fusion respects your privacy. This page explains the customer
          information we use when handling orders and communicating with
          customers.
        </p>

        <h2>Information We Use</h2>
        <p>We use customer information relating to:</p>

        <ul>
          <li>Orders and order processing</li>
          <li>Payments and payment confirmation</li>
          <li>Customer contact and support</li>
        </ul>

        <h2>How We Use Information</h2>
        <p>
          We use this information to manage customer orders, confirm payments,
          communicate about orders, and respond to customer questions.
        </p>

        <h2>Payment Information</h2>
        <p>
          Pickle Fusion accepts payments through UPI, Razorpay, and cards.
          Payment information is used in connection with processing and
          confirming customer payments.
        </p>

        <h2>Contact Us</h2>
        <p>
          If you have questions about this policy or your information, contact
          us:
        </p>

        <ul>
          <li>
            Email:{" "}
            <a href="mailto:picklefusion.store@gmail.com">
              picklefusion.store@gmail.com
            </a>
          </li>
          <li>
            WhatsApp:{" "}
            <a
              href="https://wa.me/918885851441"
              target="_blank"
              rel="noreferrer"
            >
              Chat with Pickle Fusion
            </a>
          </li>
        </ul>
      </>
    ),
  },

  terms: {
    title: "Terms & Conditions",
    body: (
      <>
        <p>
          These terms provide basic information about ordering from Pickle
          Fusion. Please contact us if you need clarification before placing an
          order.
        </p>

        <h2>Orders</h2>
        <p>
          Customers can browse products on our website and place orders through
          the available ordering options, subject to product availability.
        </p>

        <h2>Payments</h2>
        <p>
          Available payment options include UPI, Razorpay, and card payments.
        </p>

        <h2>Shipping</h2>
        <p>
          We provide pan-India shipping. Orders are dispatched within 1–2 days
          after order confirmation. Please refer to our{" "}
          <Link href="/shipping-policy">Shipping Policy</Link> for further
          details.
        </p>

        <h2>Damaged or Incorrect Orders</h2>
        <p>
          Our stated resolution for damaged or incorrect orders is replacement.
          Please refer to our{" "}
          <Link href="/refund-policy">Refund & Replacement Policy</Link>.
        </p>

        <h2>Contact</h2>
        <p>
          For questions about orders or these terms, contact us at{" "}
          <a href="mailto:picklefusion.store@gmail.com">
            picklefusion.store@gmail.com
          </a>
          .
        </p>

        <p>
          You can also contact us through{" "}
          <a href="https://wa.me/918885851441" target="_blank" rel="noreferrer">
            WhatsApp
          </a>
          .
        </p>
      </>
    ),
  },

  faq: {
    title: "Frequently Asked Questions",
    body: (
      <div className="faq-content">
        <p>
          Find answers to common questions about Pickle Fusion, our homemade
          Andhra pickles, products and ordering.
        </p>

        <div className="faq-list">
          {faqItems.map((item) => (
            <details className="faq-item" key={item.question}>
              <summary>
                <span>{item.question}</span>
                <span aria-hidden="true" className="faq-icon">
                  +
                </span>
              </summary>

              <div className="faq-answer">
                <p>{item.answer}</p>
              </div>
            </details>
          ))}
        </div>

        <section className="faq-contact">
          <h2>Still have questions?</h2>
          <p>Our team is happy to help with product and ordering enquiries.</p>
          <a href="https://wa.me/918885851441">Contact us on WhatsApp →</a>
          <p>
            Email:{" "}
            <a href="mailto:picklefusion.store@gmail.com">
              picklefusion.store@gmail.com
            </a>
          </p>
        </section>
      </div>
    ),
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const path = slug.join("/");

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.picklefusion.in"
  ).replace(/\/+$/, "");

  // =========================================
  // PRODUCT PAGE SEO
  // =========================================

  if (slug[0] === "products" && slug.length === 2) {
    const product = await getProductBySlug(slug[1]);

    if (!product) {
      return {
        title: "Product Not Found | Pickle Fusion",
        robots: {
          index: false,
          follow: false,
        },
      };
    }

    const title = `${product.name} | Buy Online | Pickle Fusion`;

    // Use the product's own description for better SEO
    const rawDescription =
      product.shortDescription?.trim() ||
      product.description?.trim() ||
      `Buy ${product.name} online from Pickle Fusion. Explore authentic homemade Andhra flavours from Vijayawada, India.`;

    // Keep the meta description concise
    const description =
      rawDescription.length > 160
        ? `${rawDescription.slice(0, 157).trimEnd()}...`
        : rawDescription;

    const canonical = `${siteUrl}/products/${product.slug}`;

    return {
      title: {
        absolute: title,
      },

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
          ? {
              images: [
                {
                  url: product.imageUrl,
                  alt: `${product.name} - Pickle Fusion`,
                },
              ],
            }
          : {}),
      },

      twitter: {
        card: "summary_large_image",
        title,
        description,
        ...(product.imageUrl
          ? {
              images: [product.imageUrl],
            }
          : {}),
      },

      robots: {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
          "max-video-preview": -1,
        },
      },
    };
  }

  // =========================================
  // CATEGORY PAGE SEO
  // =========================================

  if (slug[0] === "categories" && slug.length === 2) {
    const categories = await listCategories();

    const category = categories.find((item) => item.slug === slug[1]);

    if (!category) {
      return {
        title: "Category Not Found | Pickle Fusion",
        robots: {
          index: false,
          follow: false,
        },
      };
    }

    const title = `${category.name} Online | Pickle Fusion`;

    const description =
      `Explore ${category.name} at Pickle Fusion. ` +
      "Discover authentic homemade Andhra flavours and order online across India.";

    const canonical = `${siteUrl}/categories/${category.slug}`;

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
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
      robots: {
        index: true,
        follow: true,
      },
    };
  }

  // =========================================
  // STATIC PAGE SEO
  // =========================================

  const seoPages: Record<
    string,
    {
      title: string;
      description: string;
      index?: boolean;
    }
  > = {
    shop: {
      title: "Buy Homemade Andhra Pickles Online | Pickle Fusion",
      description:
        "Shop authentic homemade Andhra pickles from Pickle Fusion. " +
        "Discover traditional mango, gongura and other delicious pickles.",
    },

    categories: {
      title: "Andhra Pickle Categories | Pickle Fusion",
      description:
        "Explore homemade Andhra pickle categories at Pickle Fusion. " +
        "Discover traditional Indian flavours and order online.",
    },

    about: {
      title: "About Pickle Fusion | Homemade Andhra Pickles",
      description:
        "Discover the story behind Pickle Fusion and our passion " +
        "for traditional homemade Andhra pickles.",
    },

    contact: {
      title: "Contact Pickle Fusion | Vijayawada",
      description:
        "Contact Pickle Fusion in Vijayawada for pickle orders, " +
        "product enquiries and customer support.",
    },

    "food-safety": {
      title: "Food Safety & Registration | Pickle Fusion",
      description:
        "View Pickle Fusion food business registration information " +
        "and food safety details.",
    },

    faq: {
      title: "Frequently Asked Questions | Pickle Fusion",
      description:
        "Learn about Pickle Fusion's homemade Andhra pickles, product varieties, " +
        "ordering options and customer support in Vijayawada.",
    },

    "shipping-policy": {
      title: "Shipping Policy | Pickle Fusion",
      description:
        "Learn about Pickle Fusion's pan-India shipping coverage and " +
        "order dispatch within 1–2 days.",
    },

    "refund-policy": {
      title: "Refund & Replacement Policy | Pickle Fusion",
      description:
        "Learn how Pickle Fusion handles replacement requests for damaged " +
        "or incorrect orders.",
    },

    "privacy-policy": {
      title: "Privacy Policy | Pickle Fusion",
      description:
        "Learn how Pickle Fusion uses customer information for orders, " +
        "payments and customer communication.",
    },

    terms: {
      title: "Terms & Conditions | Pickle Fusion",
      description:
        "Read the terms and conditions for ordering from Pickle Fusion, " +
        "including payments, shipping and replacements.",
    },
  };

  // =========================================
  // CART AND CHECKOUT - NOINDEX
  // =========================================

  if (path === "cart" || path === "checkout") {
    return {
      title:
        path === "cart"
          ? "Shopping Cart | Pickle Fusion"
          : "Checkout | Pickle Fusion",
      robots: {
        index: false,
        follow: true,
      },
    };
  }

  // =========================================
  // APPLY STATIC PAGE METADATA
  // =========================================

  const page = slug.length === 1 ? seoPages[path] : undefined;

  if (page) {
    const canonical = `${siteUrl}/${path}`;

    return {
      title: { absolute: page.title },
      description: page.description,
      alternates: {
        canonical,
      },
      openGraph: {
        type: "website",
        siteName: "Pickle Fusion",
        title: page.title,
        description: page.description,
        url: canonical,
        locale: "en_IN",
      },
      twitter: {
        card: "summary_large_image",
        title: page.title,
        description: page.description,
      },
      robots: {
        index: page.index !== false,
        follow: true,
        googleBot: {
          index: page.index !== false,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
          "max-video-preview": -1,
        },
      },
    };
  }

  // =========================================
  // UNKNOWN URLS - NOINDEX
  // =========================================

  return {
    title: "Page Not Found | Pickle Fusion",
    robots: {
      index: false,
      follow: false,
    },
  };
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

      description:
        product.shortDescription ||
        product.description ||
        `${product.name} from Pickle Fusion.`,

      ...(product.imageUrl
        ? {
            image: [product.imageUrl],
          }
        : {}),

      category: product.category,

      brand: {
        "@type": "Brand",
        name: "Pickle Fusion",
      },

      url: productUrl,

      ...(product.variants.length > 0
        ? {
            offers: product.variants.map((variant) => ({
              "@type": "Offer",
              url: productUrl,
              priceCurrency: "INR",
              price: variant.price,
              name: variant.weight,

              ...(variant.stock_quantity !== null
                ? {
                    availability:
                      variant.stock_quantity > 0
                        ? "https://schema.org/InStock"
                        : "https://schema.org/OutOfStock",
                  }
                : {}),

              itemCondition: "https://schema.org/NewCondition",

              seller: {
                "@type": "Organization",
                name: "Pickle Fusion",
              },
            })),
          }
        : {}),
    };

    const categories = await listCategories();
    const category = categories.find((item) => item.name === product.category);

    const breadcrumbItems = [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: siteUrl,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Shop",
        item: `${siteUrl}/shop`,
      },
      ...(category
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: category.name,
              item: `${siteUrl}/categories/${category.slug}`,
            },
          ]
        : []),
      {
        "@type": "ListItem",
        position: category ? 4 : 3,
        name: product.name,
        item: productUrl,
      },
    ];

    const breadcrumb = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbItems,
    };
    const allProducts = await listProducts();

    const relatedProducts = allProducts
      .filter(
        (item) =>
          item.category === product.category &&
          item.slug !== product.slug &&
          item.variants.length > 0,
      )
      .slice(0, 4);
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
        <ProductDetail
          product={product}
          relatedProducts={relatedProducts}
          categorySlug={category?.slug}
        />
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
  if (path === "checkout") {
    return <Checkout products={await listProducts()} />;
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
              <Link href={`/categories/${category.slug}`} key={category.slug}>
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

    const category = categories.find((item) => item.slug === categorySlug);

    if (category) {
      return (
        <main className="wrap page">
          <p className="eyebrow">PICKLE FUSION</p>
          <h1>{category.name}</h1>
          <Catalog products={await listProducts({ category: category.name })} />
        </main>
      );
    }
  }

  const page = pages[path];

  if (page) {
    const faqSchema =
      path === "faq"
        ? {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqItems.map((item) => ({
              "@type": "Question",
              name: item.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: item.answer,
              },
            })),
          }
        : null;

    return (
      <>
        {faqSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(faqSchema).replace(/</g, "\\u003c"),
            }}
          />
        )}

        <main className="wrap page prose">
          <p className="eyebrow">PICKLE FUSION</p>
          <h1>{page.title}</h1>
          {page.body}
        </main>
      </>
    );
  }

  notFound();
}
