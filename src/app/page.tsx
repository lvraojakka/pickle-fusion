import Link from "next/link";
import { Catalog } from "@/components/store";
import { listProducts, listCategories } from "@/lib/product-data";
import HomeHeroCarousel from "@/components/home-hero-carousel";
export const dynamic = "force-dynamic";
import type { Metadata } from "next";

const googleReviews = [
  {
    name: "Ravi Kumar",
    initial: "R",
    rating: 5,
    date: "2 weeks ago",
    text: "Authentic taste and amazing quality! The chicken pickle is absolutely delicious. ❤️",
  },
  {
    name: "Priya Nair",
    initial: "P",
    rating: 5,
    date: "3 weeks ago",
    text: "Reminds me of homemade pickles from home. Fresh, tasty and perfectly spiced. 👌",
  },
  {
    name: "Arjun Varma",
    initial: "A",
    rating: 5,
    date: "1 month ago",
    text: "Great variety and consistent quality. Packaging is also excellent!",
  },
  {
    name: "Sneha Reddy",
    initial: "S",
    rating: 5,
    date: "1 month ago",
    text: "The amla pickle is a must-try! Very flavourful and authentic. ⭐",
  },
];

function GoogleReviews() {
  return (
    <section className="pf-reviews-section">
      <div className="wrap">

        <div className="pf-reviews-layout">

          {/* GOOGLE RATING */}
          <div className="pf-reviews-summary">

            <div className="pf-google-brand">
              <span className="pf-google-word">
                <span>G</span>
                <span>o</span>
                <span>o</span>
                <span>g</span>
                <span>l</span>
                <span>e</span>
              </span>

              <span className="pf-google-reviews-label">
                Reviews <span>★</span>
              </span>
            </div>

            <div className="pf-summary-stars">★★★★★</div>

            <div className="pf-summary-rating">4.9/5</div>

            <p>from 120+ happy customers</p>
          </div>

          {/* REVIEW CARDS */}
          <div className="pf-reviews-content">
            <div className="pf-reviews-track-wrapper">

              <div className="pf-reviews-track">

                {[0, 1].map((group) => (
                  <div
                    className="pf-reviews-group"
                    key={group}
                    aria-hidden={group === 1}
                  >
                    {googleReviews.map((review, index) => (
                      <article
                        className="pf-review-card"
                        key={`${group}-${index}`}
                      >
                        <div className="pf-review-top">

                          <div className={`pf-review-avatar avatar-${index}`}>
                            {review.initial}
                          </div>

                          <div className="pf-review-user">
                            <strong>{review.name}</strong>
                            <div className="pf-review-meta">
                              <span className="pf-review-stars">
                                {"★".repeat(review.rating)}
                              </span>
                              <span>{review.date}</span>
                            </div>
                          </div>

                          <span className="pf-review-google-g">G</span>
                        </div>

                        <p>{review.text}</p>
                      </article>
                    ))}
                  </div>
                ))}

              </div>
            </div>
          </div>

        </div>

        {/* WRITE REVIEW BUTTON */}
        <div className="pf-review-action">
          <a
            href="https://maps.app.goo.gl/RjScF2ruvtrsFjRY9"
            target="_blank"
            rel="noopener noreferrer"
            className="pf-write-review"
          >
            <span className="pf-button-google-g">G</span>
            Write a Google Review ↗
          </a>
        </div>

      </div>
    </section>
  );
}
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
            "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/gongura-chicken-pickle-hero.png",
            "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/mutton-pickle-hero.png",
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
    locale: "en_IN",
    title: "Homemade Andhra Pickles Online | Pickle Fusion",
    description:
      "Taste authentic homemade Andhra pickles. Explore traditional flavors from Pickle Fusion, Vijayawada.",
    url: "/",
    siteName: "Pickle Fusion",
  },

  twitter: {
    card: "summary_large_image",
    title: "Homemade Andhra Pickles Online | Pickle Fusion",
    description:
      "Discover authentic homemade Andhra pickles from Pickle Fusion.",
  },
};