import Link from "next/link";
import { Catalog } from "@/components/store";
import { listProducts, listCategories } from "@/lib/product-data";
import HomeHeroCarousel from "@/components/home-hero-carousel";
import GoogleReviews from "@/components/google-reviews";
export const dynamic = "force-dynamic";
import type { Metadata } from "next";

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
      <section className="wrap safetycall">
        <div>
          <p className="eyebrow">MADE IN VIJAYAWADA</p>
          <h2>
            Food safety
            <br />
            matters to us.
          </h2>
          <p>View the registration details for Pickle Fusion.</p>
        </div>
        <Link href="/food-safety" className="button outline">
          Food safety & registration →
        </Link>
      </section>
      <section className="whats">
        <p>Have a question or ready to order?</p>
        <a href="https://wa.me/918885851441" target="_blank" rel="noreferrer">
          Chat with us on WhatsApp ↗
        </a>
      </section>
    </main>
  );
}

export const metadata: Metadata = {
  title: "Homemade Andhra Pickles Online | Pickle Fusion",

  description:
    "Shop authentic homemade Andhra pickles from Pickle Fusion, Vijayawada. Explore traditional gongura, mango and flavorful pickles delivered across India.",

  alternates: {
    canonical: "/",
  },

  openGraph: {
    type: "website",
    url: "https://www.picklefusion.in/",
    siteName: "Pickle Fusion",
    title: "Pickle Fusion | Where Spice Meets Bite",
    description:
      "Authentic homemade Andhra pickles. Every jar, a family recipe.",
    images: [
      {
        url: "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/og-image-wa.jpg",
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "Pickle Fusion - Authentic Veg and Non-Veg Pickles",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Homemade Andhra Pickles Online | Pickle Fusion",
    description:
      "Discover authentic homemade Andhra pickles from Pickle Fusion.",
    images: [
      "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/og-image-wa.jpg",
    ],
  },
};
