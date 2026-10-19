import Link from "next/link";
import { Catalog } from "@/components/store";
import { listProducts } from "@/lib/product-data";
import HomeHeroCarousel from "@/components/home-hero-carousel";
export const dynamic = "force-dynamic";
export default async function Home() {
  const products = await listProducts();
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
        <div className="categorytiles">
          <Link href="/categories/regular-pickles">
            <b>01</b>
            <span>
              Regular
              <br />
              Pickles
            </span>
            <i>Explore →</i>
          </Link>
          <Link href="/categories/gongura-pickles">
            <b>02</b>
            <span>
              Gongura
              <br />
              Pickles
            </span>
            <i>Explore →</i>
          </Link>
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
      <section className="storyband">
        <div className="wrap storyinner">
          <div>
            <p className="eyebrow">THE PICKLE FUSION WAY</p>
            <h2>
              Good food brings
              <br />
              <em>good mood.</em>
            </h2>
          </div>
          <div className="storypoints">
            <span>✳ &nbsp; Homemade taste</span>
            <span>✳ &nbsp; Fresh ingredients</span>
            <span>✳ &nbsp; Traditional recipe</span>
            <span>✳ &nbsp; Made with love</span>
          </div>
        </div>
      </section>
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
