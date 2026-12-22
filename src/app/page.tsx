import Link from "next/link";
import { Catalog } from "@/components/store";
import { listProducts, listCategories } from "@/lib/product-data";
import HomeHeroCarousel from "@/components/home-hero-carousel";
import GoogleReviews from "@/components/google-reviews";
export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { BundlesAndCombo } from "@/components/bundles-combo";
import SafetyWhySection from "@/components/safety-why-section";

export default async function Home() {
  const [products, categories] = await Promise.all([
    listProducts(),
    listCategories(),
  ]);

  return (
    <main>
      <section className="hero">
        <HomeHeroCarousel
          images={[
            "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/pickle-fusion-mango-hero.gif",
            "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/pickle-fusion-brinjal-hero.gif",
            "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/pickle-fusion-gongura-chicken-hero.gif",
            "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/pickle-fusion-prawns-hero.gif",
            "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/prawns-pickle-hero.png",
          ]}
        />

        <div className="hero-carousel-content">
          <p className="hero-carousel-eyebrow">HOMEMADE IN VIJAYAWADA</p>

          <h1 className="hero-carousel-title">
            Every jar, a
            <br />
            <span>family recipe.</span>
          </h1>

          <p className="hero-carousel-description">
            Authentic Andhra pickles, rooted in tradition and made to bring
            every meal to life.
          </p>

          <Link href="/shop" className="hero-carousel-shop-button">
            Shop Now <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="hero-note">
          PICKLE FUSION <span>·</span> Made With Love
        </div>
        <div className="hero-left-note">
          Where Spice <span>·</span> Meets Bite
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <div>
            <p className="eyebrow">A JAR FOR EVERY TABLE</p>
            <h2>
              Find your kind of <em>spice.</em>
            </h2>
          </div>
          <Link href="/categories" className="textlink">
            Explore all →
          </Link>
        </div>
        <div className="categorytiles categorytiles-four">
          {categories.slice(0, 4).map((category, index) => (
            <Link href={`/categories/${category.slug}`} key={category.slug}>
              <b>{String(index + 1).padStart(2, "0")}</b>
              <span>{category.name}</span>
              <i>Explore →</i>
            </Link>
          ))}
        </div>
      </section>
      <BundlesAndCombo products={products} />
      <section className="section cream">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow">FROM OUR KITCHEN</p>
              <h2>
                Pickle <em>favourites.</em>
              </h2>
            </div>
          </div>
          <Catalog products={products} initialLimit={4} />
        </div>
      </section>
      <GoogleReviews />
      <SafetyWhySection />
    </main>
  );
}

export const metadata: Metadata = {
  title: "Best Homemade Andhra Pickles Online | Vijayawada - Pickle Fusion",
  description:
    "Order the best homemade Andhra pickles online from Pickle Fusion, Vijayawada. Traditional small-batch mango (avakaya), gongura, chicken & prawns pickles delivered across India.",
  keywords: [
    "best pickles online",
    "best home pickles in Vijayawada",
    "homemade Andhra pickles",
    "Andhra pickles online",
    "Vijayawada homemade pickles",
    "gongura chicken pickle",
    "mango avakaya pickle online",
    "non veg pickles online India",
  ],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://www.picklefusion.in/",
    siteName: "Pickle Fusion",
    title: "Pickle Fusion | Best Homemade Andhra Pickles in Vijayawada",
    description:
      "Authentic small-batch homemade veg & non-veg Andhra pickles from Vijayawada. Delivered across India.",
    images: [
      {
        url: "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/og-image-wa.jpg",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "Pickle Fusion - Best Homemade Veg and Non-Veg Andhra Pickles in Vijayawada",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Best Homemade Andhra Pickles Online | Pickle Fusion Vijayawada",
    description:
      "Authentic homemade veg & non-veg Andhra pickles handcrafted in Vijayawada and delivered across India.",
    images: [
      "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/og-image-wa.jpg",
    ],
  },
};
