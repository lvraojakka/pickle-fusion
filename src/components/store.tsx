"use client";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { money, type Product, RazorpayOptions } from "@/lib/catalog";
import { addCartLine, CartLine } from "@/lib/cart";
import { Mail, Phone, ShoppingBag, UserRound } from "lucide-react";
import {
  Leaf,
  ShieldCheck,
  Heart,
  Truck,
  LockKeyhole,
  ChevronRight,
} from "lucide-react";
import { supabaseAuth } from "@/lib/supabase/supabase-client";
import OrderProcessing from "@/components/order-processing";
import { trackGAEvent } from "@/components/google-analytics";
import DeliveryTicker from "./delivery-ticker";
import TypewriterText from "./typewriter-text";
type Item = CartLine;

export function StoreHeader() {
  const [count, setCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [themeReady, setThemeReady] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem("pickle-theme");
    const saved = savedTheme === "dark" ? "dark" : "light";

    setTheme(saved);
    document.documentElement.dataset.theme = saved;
    setThemeReady(true);

    const read = () => {
      try {
        setCount(
          (
            JSON.parse(localStorage.getItem("pf-cart") || "[]") as Item[]
          ).reduce((total, item) => total + item.qty, 0),
        );
      } catch {
        setCount(0);
      }
    };

    read();
    window.addEventListener("storage", read);
    window.addEventListener("cartchange", read);

    return () => {
      window.removeEventListener("storage", read);
      window.removeEventListener("cartchange", read);
    };
  }, []);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  function toggleTheme() {
    const next = theme === "light" ? "dark" : "light";

    setTheme(next);
    document.documentElement.dataset.theme = next;
    localStorage.setItem("pickle-theme", next);
  }

  return (
    <header className="header">
      {/* International Delivery Announcement */}
      <DeliveryTicker />

      {/* Existing Main Navigation */}
      <div className="nav wrap">
        <button
          className="menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? "×" : "☰"}
        </button>

        <Link className="wordmark" href="/" onClick={() => setMenuOpen(false)}>
          PICKLE <i>FUSION</i>
          <small>Where Spice Meets Bite</small>
        </Link>

        <nav
          id="primary-navigation"
          className={menuOpen ? "open" : ""}
          aria-label="Primary navigation"
        >
          <Link href="/shop" onClick={() => setMenuOpen(false)}>
            Shop
          </Link>

          <Link
            href="/categories/regular-pickles"
            onClick={() => setMenuOpen(false)}
          >
            Regular Pickles
          </Link>

          <Link
            href="/categories/gongura-pickles"
            onClick={() => setMenuOpen(false)}
          >
            Gongura Pickles
          </Link>

          <Link href="/about" onClick={() => setMenuOpen(false)}>
            Our Story
          </Link>

          <Link href="/faq" onClick={() => setMenuOpen(false)}>
            FAQ
          </Link>

          <Link href="/contact" onClick={() => setMenuOpen(false)}>
            Contact
          </Link>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            disabled={!themeReady}
            aria-label={
              theme === "light" ? "Switch to dark mode" : "Switch to light mode"
            }
            title={theme === "light" ? "Dark mode" : "Light mode"}
          >
            <span aria-hidden="true">{theme === "light" ? "☾" : "☀"}</span>
          </button>

          <Link
            href="/account"
            className="header-account-icon"
            aria-label="My Account"
            title="My Account"
          >
            <UserRound size={21} strokeWidth={1.7} />
          </Link>

          <Link
            className="cartlink"
            href="/cart"
            aria-label={`Shopping bag, ${count} items`}
          >
            <ShoppingBag size={22} strokeWidth={1.6} />

            {count > 0 && <span className="cartlink-count">{count}</span>}
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SocialIcon({ name }: { name: string }) {
  switch (name) {
    case "Instagram":
      return (
        <svg
          viewBox="0 0 24 24"
          width="21"
          height="21"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r=".8" fill="currentColor" />
        </svg>
      );

    case "Facebook":
      return (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor">
          <path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.3v3h2.8v8z" />
        </svg>
      );

    case "WhatsApp":
      return (
        <svg
          viewBox="0 0 24 24"
          width="21"
          height="21"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-4.7A8.5 8.5 0 1 1 20.5 11.5Z" />
          <path d="M8.5 8.1c.3-.6.6-.6 1-.6h.4c.2 0 .4.1.5.4l.8 1.8c.1.2.1.4-.1.6l-.6.7c-.2.2-.2.4 0 .7.5.9 1.3 1.6 2.2 2.1.3.2.5.2.7-.1l.8-.9c.2-.2.4-.3.7-.1l1.7.8c.3.2.4.3.4.5 0 .3-.2 1.2-.8 1.7-.6.5-1.4.7-2.3.4-1-.3-2.2-.8-3.5-2-1.1-1-1.8-2.2-2.1-3.1-.3-.9 0-1.7.2-2.1Z" />
        </svg>
      );

    case "YouTube":
      return (
        <svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor">
          <path d="M23 7a3 3 0 0 0-2.1-2.1C19 4.4 12 4.4 12 4.4s-7 0-8.9.5A3 3 0 0 0 1 7a31 31 0 0 0-.5 5 31 31 0 0 0 .5 5 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5A3 3 0 0 0 23 17a31 31 0 0 0 .5-5 31 31 0 0 0-.5-5ZM9.5 15.5v-7l6 3.5Z" />
        </svg>
      );
    case "Email":
      return (
        <svg
          viewBox="0 0 24 24"
          width="21"
          height="21"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m4 7 8 6 8-6" />
        </svg>
      );
    case "Location":
      return (
        <svg
          viewBox="0 0 24 24"
          width="21"
          height="21"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.5" />
        </svg>
      );
    case "Clock":
      return (
        <svg
          viewBox="0 0 24 24"
          width="21"
          height="21"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.5 2" />
        </svg>
      );

    default:
      return null;
  }
}

export function FoodTypeLogo({
  type,
  size = 28,
  showLabel = false,
}: {
  type: "veg" | "non_veg";
  size?: number;
  showLabel?: boolean;
}) {
  const isVeg = type === "veg";
  const color = isVeg ? "#009e50" : "#c21f35";

  return (
    <span
      className={`pf-food-type ${isVeg ? "pf-food-veg" : "pf-food-nonveg"}`}
      title={isVeg ? "Vegetarian" : "Non-vegetarian"}
      aria-label={isVeg ? "Vegetarian" : "Non-vegetarian"}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        fill="none"
        aria-hidden="true"
      >
        {/* Official-style square border */}
        <rect
          x="5"
          y="5"
          width="90"
          height="90"
          stroke={color}
          strokeWidth="5"
        />

        {isVeg ? (
          <circle cx="50" cy="50" r="27" fill={color} />
        ) : (
          <path d="M50 25 L82 76 L18 76 Z" fill={color} />
        )}
      </svg>

      {showLabel && (
        <span className="pf-food-type-label" style={{ color }}>
          {isVeg ? "VEG" : "NON-VEG"}
        </span>
      )}
    </span>
  );
}

export function StoreFooter() {
  const year = new Date().getFullYear();

  const exploreLinks = [
    { label: "Shop all", href: "/shop" },
    { label: "FSSAI Food Safety", href: "/food-safety" },
    { label: "About", href: "/about" },
  ];

  const helpLinks = [
    { label: "FAQ", href: "/faq" },
    { label: "Contact", href: "/contact" },
    { label: "Shipping info", href: "/shipping-policy" },
    { label: "Refund info", href: "/refund-policy" },
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "T&C", href: "/terms" },
  ];

  const socialLinks = [
    { label: "Instagram", href: "https://www.instagram.com/picklefusion.in" },
    { label: "Facebook", href: "https://facebook.com/" },
    { label: "WhatsApp", href: "https://wa.me/918885851441" },
    { label: "YouTube", href: "https://youtube.com/" },
  ];

  return (
    <footer className="footer">
      <div className="footer-main">
        {/* BRAND */}
        <div className="footer-brand">
          <Link href="/" className="footer-logo">
            PICKLE FUSION
          </Link>

          <div className="footer-tagline">
            <span />
            <em>Where Spice Meets Bite</em>
            <span />
          </div>

          <p className="footer-description">
            homemade Andhra pickles, traditional recipes, quality ingredients,
            and delicious flavors. Rooted in the rich culinary heritage of
            Andhra Pradesh, straight to your dining table.
          </p>

          <div className="footer-socials">
            {socialLinks.map(({ label, href }) => (
              <a
                key={label}
                href={href}
                className="footer-social-link"
                aria-label={label}
                target="_blank"
                rel="noreferrer"
              >
                <SocialIcon name={label} />
              </a>
            ))}
          </div>
        </div>

        {/* OUR PROMISE */}
        <div className="footer-promise">
          <h3 className="footer-heading">OUR PROMISE</h3>
          <span className="footer-heading-line" />

          <p className="footer-promise-text">
            Bringing you bold, traditional non-veg pickles made with premium
            ingredients and time-honored recipes.
          </p>

          <div className="footer-features">
            <div className="footer-feature">
              <span className="footer-feature-icon">
                <Leaf size={27} strokeWidth={1.7} />
              </span>
              <span>
                Premium
                <br />
                Ingredients
              </span>
            </div>

            <div className="footer-feature">
              <span className="footer-feature-icon">
                <ShieldCheck size={27} strokeWidth={1.7} />
              </span>
              <span>
                Food Safety
                <br />
                First
              </span>
            </div>

            <div className="footer-feature">
              <span className="footer-feature-icon">
                <Heart size={27} strokeWidth={1.7} />
              </span>
              <span>
                Homemade
                <br />
                with Care
              </span>
            </div>
          </div>
        </div>

        {/* EXPLORE */}
        <div className="footer-nav">
          <h3 className="footer-heading">EXPLORE</h3>
          <span className="footer-heading-line" />

          <nav aria-label="Explore">
            {exploreLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="footer-nav-link"
              >
                <span>{item.label}</span>
                <ChevronRight size={17} />
              </Link>
            ))}
          </nav>
        </div>

        {/* HELP */}
        <div className="footer-nav">
          <h3 className="footer-heading">HELP</h3>
          <span className="footer-heading-line" />

          <nav aria-label="Help">
            {helpLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="footer-nav-link"
              >
                <span>{item.label}</span>
                <ChevronRight size={17} />
              </Link>
            ))}
          </nav>
        </div>

        {/* OUR ADDRESS */}
        <div className="footer-address">
          <h3 className="footer-heading footer-address-heading">OUR ADDRESS</h3>

          <span className="footer-heading-line" />

          <address>
            Jakka Adilakshmi,
            <br />
            4-32-6/1, Bhimanavaripeta,
            <br />
            Near Milk Project,
            <br />
            Vijayawada – 520009.
          </address>
          <div className="footer-contact-details">
            <a href="tel:+918885851441">
              <Phone size={16} />
              <span>+91 8885851441</span>
            </a>

            <a href="mailto:picklefusion.store@gmail.com">
              <Mail size={16} />
              <span>picklefusion.store@gmail.com</span>
            </a>
          </div>
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div className="footer-bottom">
        <p className="footer-copyright">
          © {year} Pickle Fusion · Vijayawada. All rights reserved.
        </p>

        <div className="footer-bottom-item">
          <Truck size={22} />
          <span>Reliable Shipping</span>
        </div>

        <div className="footer-bottom-item">
          <LockKeyhole size={21} />
          <span>Secure Payments</span>
        </div>

        <div className="footer-bottom-item">
          <ShieldCheck size={22} />
          <span>Quality You Can Trust</span>
        </div>

        <div className="footer-bottom-item footer-made">
          <Heart size={25} />
          <span>
            Made with love in <strong>Vijayawada, India</strong>
          </span>
        </div>
      </div>
    </footer>
  );
}

export function ProductCard({ product: p }: { product: Product }) {
  return (
    <Link
      className="product-card"
      href={"/products/" + p.slug}
      onClick={() => {
        trackGAEvent("select_item", {
          item_list_name: "Shop",
          items: [
            {
              item_id: p.slug,
              item_name: p.name,
              item_category: p.category,
              price: p.variants[0]?.price,
            },
          ],
        });
      }}
    >
      <div className={`jar ${p.imageUrl ? "has-photo" : ""}`}>
        {p.imageUrl ? (
          <Image
            src={p.imageUrl}
            alt={`${p.name} ${p.category} - Pickle Fusion`}
            width={300}
            height={300}
            sizes="(max-width: 480px) 44vw, (max-width: 768px) 30vw, 280px"
            quality={75}
            loading="lazy"
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />
        ) : (
          <span className="product-image-placeholder">P F</span>
        )}
      </div>
      <div className="cardbody">
        <small className="eyebrow">{p.category}</small>
        <div className="pf-product-title-row">
          <h3>{p.name}</h3>
          <FoodTypeLogo type={p.foodType} size={18} showLabel />
        </div>
        <p>
          From <b>{money(p.variants[0].price)}</b>
        </p>
        <div className="weights">
          {p.variants.map((v) => (
            <span key={v.weight}>{v.weight}</span>
          ))}
        </div>
        <span className="textlink">Choose your jar →</span>
      </div>
    </Link>
  );
}
export function Catalog({
  products,
  category,
  initialLimit,
}: {
  products: Product[];
  category?: string;
  initialLimit?: number;
}) {
  const [q, setQ] = useState("");
  const [foodFilter, setFoodFilter] = useState<"all" | "veg" | "non_veg">(
    "all",
  );
  const [expanded, setExpanded] = useState(false);

  const filtered = products.filter((p) => {
    const matchesCategory = !category || p.category === category;
    const matchesSearch = p.name.toLowerCase().includes(q.toLowerCase());
    const matchesFood = foodFilter === "all" || p.foodType === foodFilter;

    return matchesCategory && matchesSearch && matchesFood;
  });
  const limited = Boolean(
    initialLimit && !q && filtered.length > initialLimit && !expanded,
  );
  const visible = limited ? filtered.slice(0, initialLimit) : filtered;
  return (
    <>
      <div className="catalogtools pf-catalog-tools">
        <label className="searchbox">
          <span aria-hidden="true">⌕</span>
          <input
            aria-label="Search pickles"
            placeholder="Find your favourite..."
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setExpanded(false);
            }}
          />
          {q && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQ("");
                setExpanded(false);
              }}
            >
              ×
            </button>
          )}
        </label>

        <div
          className="pf-food-filter"
          role="group"
          aria-label="Filter pickles by food type"
        >
          <button
            type="button"
            className={foodFilter === "all" ? "active" : ""}
            aria-pressed={foodFilter === "all"}
            onClick={() => {
              setFoodFilter("all");
              setExpanded(false);
            }}
          >
            All
          </button>

          <button
            type="button"
            className={foodFilter === "veg" ? "active" : ""}
            aria-pressed={foodFilter === "veg"}
            onClick={() => {
              setFoodFilter("veg");
              setExpanded(false);
            }}
          >
            <span className="pf-filter-veg-icon" aria-hidden="true">
              ●
            </span>
            Veg
          </button>

          <button
            type="button"
            className={foodFilter === "non_veg" ? "active" : ""}
            aria-pressed={foodFilter === "non_veg"}
            onClick={() => {
              setFoodFilter("non_veg");
              setExpanded(false);
            }}
          >
            <span className="pf-filter-nonveg-icon" aria-hidden="true">
              ▲
            </span>
            Non-Veg
          </button>
        </div>

        <span className="pf-variety-count" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "variety" : "varieties"}
        </span>
      </div>
      {filtered.length ? (
        <>
          <div className="product-grid">
            {visible.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
          {initialLimit && filtered.length > initialLimit && !q && (
            <div className="catalog-more">
              <button
                type="button"
                className="button outline"
                onClick={(e) => {
                  if (expanded) {
                    const buttonTop = e.currentTarget
                      .closest(".catalog-more")
                      ?.getBoundingClientRect().top;

                    setExpanded(false);

                    requestAnimationFrame(() => {
                      if (buttonTop !== undefined) {
                        const currentTop = document
                          .querySelector(".catalog-more")
                          ?.getBoundingClientRect().top;

                        if (currentTop !== undefined) {
                          window.scrollBy(0, currentTop - buttonTop);
                        }
                      }
                    });
                  } else {
                    setExpanded(true);
                  }
                }}
              >
                {expanded ? "Show less ↑" : "View more ↓"}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="catalog-empty">
          <span aria-hidden="true">⌕</span>
          <h3>{q ? "No pickles found" : "No pickles available yet"}</h3>
          <p>
            {q
              ? "Try another search, or clear it to see the full menu."
              : "Please check back soon, or contact us for availability."}
          </p>
          {q && (
            <button className="button outline" onClick={() => setQ("")}>
              Clear search
            </button>
          )}
        </div>
      )}
    </>
  );
}

export function ProductDetail({
  product: p,
  relatedProducts = [],
  categorySlug,
}: {
  product: Product;
  relatedProducts?: Product[];
  categorySlug?: string;
}) {
  const [variant, setVariant] = useState(0);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  const currentVariant = p.variants[variant];

  useEffect(() => {
    trackGAEvent("view_item", {
      currency: "INR",
      value: currentVariant.price,
      items: [
        {
          item_id: p.slug,
          item_name: p.name,
          item_category: p.category,
          item_variant: currentVariant.weight,
          price: currentVariant.price,
          quantity: 1,
        },
      ],
    });
  }, [p.slug, p.name, p.category, currentVariant.weight, currentVariant.price]);

  const rawStock = currentVariant.stock_quantity;

  const stock =
    typeof rawStock === "number" && Number.isFinite(rawStock)
      ? Math.max(0, Math.floor(rawStock))
      : null;

  const outOfStock = stock === 0;
  const lowStock = stock !== null && stock > 0 && stock <= 5;
  const maxQty = stock === null ? 50 : Math.min(50, stock);

  const add = () => {
    if (outOfStock || (stock !== null && qty > stock)) return;

    const key = "pf-cart";
    const arr = JSON.parse(localStorage.getItem(key) || "[]") as Item[];

    const next = addCartLine(
      arr,
      {
        slug: p.slug,
        weight: currentVariant.weight,
        qty,
      },
      [p],
    );

    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new Event("cartchange"));

    trackGAEvent("add_to_cart", {
      currency: "INR",
      value: currentVariant.price * qty,
      items: [
        {
          item_id: p.slug,
          item_name: p.name,
          item_category: p.category,
          item_variant: currentVariant.weight,
          price: currentVariant.price,
          quantity: qty,
        },
      ],
    });

    setAdded(true);
    window.setTimeout(() => setAdded(false), 2200);
  };

  const selectVariant = (index: number) => {
    const nextVariant = p.variants[index];
    const nextStock = nextVariant.stock_quantity;

    setVariant(index);

    setQty((currentQty) => {
      if (typeof nextStock !== "number") {
        return Math.min(50, currentQty);
      }

      if (nextStock <= 0) return 1;

      return Math.min(currentQty, nextStock, 50);
    });

    setAdded(false);
  };

  const wa = `https://wa.me/91${
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "8885851441"
  }?text=${encodeURIComponent(
    `Hello, I would like to order ${p.name} (${currentVariant.weight}) x ${qty}.`,
  )}`;

  return (
    <main className="wrap detail">
      {/* LEFT COLUMN: PRODUCT IMAGE + RELATED PRODUCTS */}
      <div className="detail-media-column">
        {/* MAIN PRODUCT IMAGE */}
        <div className={`detailimage ${p.imageUrl ? "has-photo" : ""}`}>
          {p.imageUrl ? (
            <Image
              src={p.imageUrl}
              alt={`${p.name} ${p.category} - Pickle Fusion`}
              width={600}
              height={600}
              sizes="(max-width: 768px) 100vw, 600px"
              quality={75}
              priority
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                display: "block",
              }}
            />
          ) : (
            <span className="product-image-placeholder">P F</span>
          )}
        </div>

        {/* RELATED PRODUCTS BELOW MAIN IMAGE */}
        {relatedProducts.length > 0 && (
          <section className="related-products">
            <div className="related-products-heading">
              <h2>You May Also Like</h2>
              <Link href="/shop">View All →</Link>
            </div>

            <div className="related-products-grid">
              {relatedProducts.slice(0, 4).map((item) => (
                <Link
                  href={`/products/${item.slug}`}
                  className="related-product-card"
                  key={item.slug}
                >
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={`${item.name} ${item.category} - Pickle Fusion`}
                      width={200}
                      height={200}
                      sizes="(max-width: 600px) 42vw, 140px"
                      quality={75}
                      loading="lazy"
                    />
                  ) : (
                    <div className="related-product-placeholder">P F</div>
                  )}

                  <div className="related-product-info">
                    <h3>{item.name}</h3>

                    {item.variants[0] && (
                      <strong>{money(item.variants[0].price)}</strong>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* RIGHT COLUMN: PRODUCT DETAILS */}
      <div className="detailcopy">
        {/* BREADCRUMB */}
        <nav className="crumb" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/shop">Shop</Link>
          <span aria-hidden="true">/</span>
          {categorySlug ? (
            <Link href={`/categories/${categorySlug}`}>{p.category}</Link>
          ) : (
            <span>{p.category}</span>
          )}
          <span aria-hidden="true">/</span>
          <span aria-current="page">{p.name}</span>
        </nav>

        <p className="eyebrow">{p.category}</p>

        <div className="pf-product-detail-title-row">
          <h1>{p.name}</h1>
          <FoodTypeLogo type={p.foodType} size={18} showLabel />
        </div>

        <p className="sub">
          <TypewriterText
            text={p.shortDescription || "Homemade taste, made with love."}
          />
        </p>

        {/* PRICE */}
        <strong className="price">{money(currentVariant.price)}</strong>
        <div className="product-trust-points">
          {[
            "100% Natural",
            "No Preservatives",
            "Traditional Recipes",
            "FSSAI Certified",
          ].map((item) => (
            <div className="trust-point" key={item}>
              <span className="trust-check">✓</span>
              <span>{item}</span>
            </div>
          ))}
        </div>
        {/* VARIANTS */}
        <label className="fieldtitle">Choose size</label>

        <div className="variantrow">
          {p.variants.map((v, i) => (
            <button
              key={v.weight}
              type="button"
              className={variant === i ? "selected" : ""}
              aria-pressed={variant === i}
              onClick={() => selectVariant(i)}
            >
              {v.weight}
              <small>{money(v.price)}</small>
            </button>
          ))}
        </div>

        {/* STOCK STATUS */}
        {stock !== null && (
          <div
            className={`stock-status ${
              outOfStock
                ? "stock-status--out"
                : lowStock
                  ? "stock-status--low"
                  : "stock-status--available"
            }`}
            role="status"
            aria-live="polite"
          >
            <span className="stock-status__icon" aria-hidden="true">
              {outOfStock ? "×" : lowStock ? "!" : "✓"}
            </span>

            <span className="stock-status__text">
              <strong>
                {outOfStock
                  ? "Out of stock"
                  : lowStock
                    ? `Only ${stock} left!`
                    : "In stock"}
              </strong>

              <small>
                {outOfStock
                  ? "This size is currently unavailable."
                  : lowStock
                    ? "Hurry, limited stock available."
                    : "Ready to order."}
              </small>
            </span>
          </div>
        )}

        {/* QUANTITY */}
        <label className="fieldtitle">Quantity</label>

        <div className={`qty ${outOfStock ? "qty-disabled" : ""}`}>
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={outOfStock || qty <= 1}
            onClick={() => setQty((q) => Math.max(1, q - 1))}
          >
            −
          </button>

          <span aria-live="polite">{qty}</span>

          <button
            type="button"
            aria-label="Increase quantity"
            disabled={outOfStock || qty >= maxQty}
            onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
          >
            +
          </button>
        </div>

        {/* ADD TO BAG */}
        <button
          type="button"
          className="button primary full desktop-add"
          onClick={add}
          disabled={outOfStock}
        >
          {outOfStock
            ? "Out of stock"
            : added
              ? "Added to bag ✓"
              : "Add to bag"}
        </button>

        {/* WHATSAPP ORDER */}
        <a
          className={`button outline full ${
            outOfStock ? "whatsapp-disabled" : ""
          }`}
          href={outOfStock ? undefined : wa}
          target={outOfStock ? undefined : "_blank"}
          rel={outOfStock ? undefined : "noreferrer"}
          aria-disabled={outOfStock}
          tabIndex={outOfStock ? -1 : 0}
          onClick={(event) => {
            if (outOfStock) event.preventDefault();
          }}
        >
          Order on WhatsApp
        </a>

        {/* TRUST FEATURES */}
        <div className="trust">
          <div className="trust-item">
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M16 27V14M16 19C9 19 6 14 6 8c6 0 10 3 10 9M16 15c0-6 4-10 10-10 0 6-4 10-10 10Z" />
            </svg>
            <span>
              Homemade
              <br />
              Taste
            </span>
          </div>

          <div className="trust-item">
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M16 27V8M16 15C10 15 7 11 7 5c6 0 9 4 9 10ZM16 19c0-6 4-10 10-10 0 6-4 10-10 10Z" />
            </svg>
            <span>
              Fresh
              <br />
              Ingredients
            </span>
          </div>

          <div className="trust-item">
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M5 15h22l-2 9H7l-2-9ZM9 15l7-7 7 7M16 8V4M16 24v4M12 28h8" />
              <path d="M22 5c0 3-2 5-5 5" />
            </svg>
            <span>
              Traditional
              <br />
              Recipe
            </span>
          </div>

          <div className="trust-item">
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M16 27 5.5 16.5C-1 9.5 9 2 16 10c7-8 17-.5 10.5 6.5L16 27Z" />
            </svg>
            <span>
              Made
              <br />
              With Love
            </span>
          </div>
        </div>

        {/* PRODUCT INFORMATION */}
        {(p.description ||
          p.ingredients ||
          p.storageInstructions ||
          p.shelfLife) && (
          <section className="product-information">
            {p.description && (
              <details className="product-info-item" open>
                <summary>
                  <svg viewBox="0 0 32 32" aria-hidden="true">
                    <path d="M7 3h12l7 7v19H7z" />
                    <path d="M19 3v8h7M11 16h11M11 21h11M11 26h7" />
                  </svg>
                  <h2>Product Description</h2>
                  <span className="product-info-arrow">⌄</span>
                </summary>
                <p>{p.description}</p>
              </details>
            )}

            {p.ingredients && (
              <details className="product-info-item">
                <summary>
                  <svg viewBox="0 0 32 32" aria-hidden="true">
                    <path d="M27 4C13 4 5 9 5 19c0 5 4 8 8 8 9 0 14-10 14-23Z" />
                    <path d="M4 28 22 10M13 19l-1-7M19 14l6 1" />
                  </svg>
                  <h2>Ingredients</h2>
                  <span className="product-info-arrow">⌄</span>
                </summary>
                <p>{p.ingredients}</p>
              </details>
            )}

            {p.storageInstructions && (
              <details className="product-info-item">
                <summary>
                  <svg viewBox="0 0 32 32" aria-hidden="true">
                    <rect x="7" y="3" width="18" height="26" rx="2" />
                    <path d="M7 12h18M12 8v1M12 17v5" />
                  </svg>
                  <h2>Storage Instructions</h2>
                  <span className="product-info-arrow">⌄</span>
                </summary>
                <p>{p.storageInstructions}</p>
              </details>
            )}

            {p.shelfLife && (
              <details className="product-info-item">
                <summary>
                  <svg viewBox="0 0 32 32" aria-hidden="true">
                    <rect x="4" y="7" width="24" height="21" rx="2" />
                    <path d="M10 3v8M22 3v8M4 14h24M10 19h2M16 19h2M22 19h0M10 23h2M16 23h2" />
                  </svg>
                  <h2>Shelf Life</h2>
                  <span className="product-info-arrow">⌄</span>
                </summary>
                <p>{p.shelfLife}</p>
              </details>
            )}
          </section>
        )}
      </div>

      {/* STICKY BUY BAR */}
      <div className="sticky-buy">
        <span>
          <small>
            {p.name} · {currentVariant.weight}
          </small>
          <b>{money(currentVariant.price)}</b>
        </span>

        <button
          type="button"
          className="button primary"
          onClick={add}
          disabled={outOfStock}
        >
          {outOfStock ? "Out of stock" : added ? "Added ✓" : "Add to bag"}
        </button>
      </div>
    </main>
  );
}

export function Cart({ products }: { products: Product[] }) {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    // Keep the existing tracking code below this line.
    const timer = window.setTimeout(() => {
      try {
        setItems(JSON.parse(localStorage.getItem("pf-cart") || "[]"));
      } catch {}
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!items.length) return;

    const cartItems = items.flatMap((item) => {
      const product = products.find((p) => p.slug === item.slug);
      const variant = product?.variants.find((v) => v.weight === item.weight);

      if (!product || !variant || item.qty <= 0) return [];

      return [
        {
          item_id: product.slug,
          item_name: product.name,
          item_category: product.category,
          item_variant: variant.weight,
          price: variant.price,
          quantity: item.qty,
        },
      ];
    });

    if (!cartItems.length) return;

    const value = cartItems.reduce(
      (total, item) => total + item.price * item.quantity,
      0,
    );

    trackGAEvent("view_cart", {
      currency: "INR",
      value,
      items: cartItems,
    });
    console.log("VIEW_CART EVENT:", {
      currency: "INR",
      value,
      items: cartItems,
    });
  }, [items, products]);
  const update = (next: Item[]) => {
    setItems(next);
    localStorage.setItem("pf-cart", JSON.stringify(next));
    if (!next.length) sessionStorage.removeItem("pf-checkout-idempotency");
    window.dispatchEvent(new Event("cartchange"));
  };
  const validItems = items.flatMap((item) => {
    const product = products.find((p) => p.slug === item.slug);
    const variant = product?.variants.find((v) => v.weight === item.weight);
    return product && variant && Number.isInteger(item.qty) && item.qty > 0
      ? [{ item, product, variant }]
      : [];
  });
  const total = validItems.reduce(
    (sum, { item, variant }) => sum + variant.price * item.qty,
    0,
  );
  const wa = `https://wa.me/91${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "8885851441"}?text=${encodeURIComponent("Hello, I would like to order: " + validItems.map(({ item, product }) => `${item.qty} × ${product.name} (${item.weight})`).join(", "))}`;
  return (
    <main className="wrap page">
      <p className="eyebrow">YOUR SELECTION</p>
      <h1>Your bag</h1>
      <p className="cart-heading-description">
        Good food brings people together. Here&apos;s what you&apos;ve added to
        your cart.
      </p>
      {!validItems.length ? (
        <div className="empty">
          <p>
            {items.length
              ? "Your saved items are no longer available."
              : "Your bag is waiting for something delicious."}
          </p>
          <Link href="/shop" className="button primary">
            Explore pickles
          </Link>
        </div>
      ) : (
        <div className="cartlayout">
          <div>
            {validItems.map(({ item, product: p, variant: v }) => {
              const idx = items.findIndex(
                (x) => x.slug === item.slug && x.weight === item.weight,
              );
              return (
                <div className="cartitem" key={`${item.slug}-${item.weight}`}>
                  <div className="mini-jar">
                    {p.imageUrl ? (
                      <Image
                        src={p.imageUrl}
                        alt={`${p.name} pickle`}
                        width={120}
                        height={120}
                        sizes="120px"
                        quality={75}
                        loading="lazy"
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          display: "block",
                          borderRadius: "inherit",
                        }}
                      />
                    ) : (
                      <span
                        role="img"
                        aria-label={`${p.name} P F`}
                        style={{
                          display: "flex",
                          width: "100%",
                          height: "100%",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "12px",
                          textAlign: "center",
                        }}
                      >
                        P F
                      </span>
                    )}
                  </div>

                  <div className="cartdesc">
                    <b>{p.name}</b>
                    <span>
                      {item.weight} · {money(v.price)}
                    </span>
                    <button
                      type="button"
                      className="remove"
                      aria-label={`Remove ${p.name} from cart`}
                      title={`Remove ${p.name}`}
                      onClick={() => {
                        trackGAEvent("remove_from_cart", {
                          currency: "INR",
                          value: v.price * item.qty,
                          items: [
                            {
                              item_id: p.slug,
                              item_name: p.name,
                              item_category: p.category,
                              item_variant: v.weight,
                              price: v.price,
                              quantity: item.qty,
                            },
                          ],
                        });

                        update(items.filter((_, j) => j !== idx));
                      }}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="16"
                        height="16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3 6h18" />
                        <path d="M8 6V4h8v2" />
                        <path d="m19 6-1 14H6L5 6" />
                        <path d="M10 11v5M14 11v5" />
                      </svg>

                      <span>Remove</span>
                    </button>
                  </div>
                  <div className="qty">
                    <button
                      aria-label={`Decrease ${p.name} quantity`}
                      onClick={() =>
                        update(
                          items.map((x, j) =>
                            j === idx
                              ? { ...x, qty: Math.max(1, x.qty - 1) }
                              : x,
                          ),
                        )
                      }
                    >
                      −
                    </button>
                    {item.qty}
                    <button
                      aria-label={`Increase ${p.name} quantity`}
                      disabled={item.qty >= 50}
                      onClick={() =>
                        update(
                          items.map((x, j) =>
                            j === idx
                              ? { ...x, qty: Math.min(50, x.qty + 1) }
                              : x,
                          ),
                        )
                      }
                    >
                      +
                    </button>
                  </div>
                  <b>{money(v.price * item.qty)}</b>
                </div>
              );
            })}
          </div>
          <aside className="summary">
            <h2>Order summary</h2>
            <div>
              <span>Subtotal</span>
              <b>{money(total)}</b>
            </div>
            <small>
              Delivery charges, if applicable, will be confirmed before payment.
            </small>
            <Link
              href="/checkout"
              className="button primary full"
              onClick={() => {
                const cartItems = items.flatMap((item) => {
                  const product = products.find((p) => p.slug === item.slug);
                  const variant = product?.variants.find(
                    (v) => v.weight === item.weight,
                  );

                  if (!product || !variant || item.qty <= 0) return [];

                  return [
                    {
                      item_id: product.slug,
                      item_name: product.name,
                      item_category: product.category,
                      item_variant: variant.weight,
                      price: variant.price,
                      quantity: item.qty,
                    },
                  ];
                });

                if (!cartItems.length) return;

                const value = cartItems.reduce(
                  (total, item) => total + item.price * item.quantity,
                  0,
                );

                trackGAEvent("begin_checkout", {
                  currency: "INR",
                  value,
                  items: cartItems,
                });
              }}
            >
              Continue to checkout
            </Link>
            <a
              href={wa}
              className="button outline full"
              target="_blank"
              rel="noreferrer"
            >
              Order via WhatsApp
            </a>
          </aside>
        </div>
      )}
    </main>
  );
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}
function loadRazorpay(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      "script[data-razorpay-checkout]",
    );
    if (existing) {
      existing.addEventListener(
        "load",
        () => resolve(Boolean(window.Razorpay)),
        { once: true },
      );
      existing.addEventListener("error", () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.dataset.razorpayCheckout = "true";
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}
const checkoutKeyStorage = "pf-checkout-idempotency";
function idempotencyKeyForCart(lines: Item[]) {
  const fingerprint = JSON.stringify(
    lines
      .map((line) => [line.slug, line.weight, line.qty])
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
  );
  const current = JSON.parse(
    sessionStorage.getItem(checkoutKeyStorage) || "null",
  ) as { fingerprint?: string; key?: string } | null;
  if (current?.fingerprint === fingerprint && typeof current.key === "string")
    return current.key;
  const key = crypto.randomUUID();
  sessionStorage.setItem(
    checkoutKeyStorage,
    JSON.stringify({ fingerprint, key }),
  );
  return key;
}
type SavedProfile = {
  fullName?: string | null;
  phone?: string | null;
  email?: string | null;
};

type SavedAddress = {
  line1?: string | null;
  line2?: string | null;
  area?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  is_default?: boolean | string | null;
};

type ProfileResponse = { profile?: SavedProfile | null };
type AddressesResponse = { addresses?: SavedAddress[] };
export function Checkout({ products }: { products: Product[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [isProcessingOrder, setIsProcessingOrder] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cartItems, setCartItems] = useState<Item[]>([]);
  const [shippingQuote, setShippingQuote] = useState<{
    shippingCharge: number;
    quoteToken: string;
    courier: string;
    estimatedDays: string | number | null;
    pincode: string;
    cartKey: string;
  } | null>(null);

  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingError, setShippingError] = useState("");

  const getCartKey = (items: Item[]) =>
    JSON.stringify(
      items
        .map(({ slug, weight, qty }) => ({
          slug,
          weight,
          quantity: qty,
        }))
        .sort(
          (a, b) =>
            a.slug.localeCompare(b.slug) ||
            a.weight.localeCompare(b.weight) ||
            a.quantity - b.quantity,
        ),
    );
  const indianStates = [
    "Andhra Pradesh",
    "Arunachal Pradesh",
    "Assam",
    "Bihar",
    "Chhattisgarh",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Madhya Pradesh",
    "Maharashtra",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Sikkim",
    "Tamil Nadu",
    "Telangana",
    "Tripura",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",
    "Andaman and Nicobar Islands",
    "Chandigarh",
    "Dadra and Nagar Haveli and Daman and Diu",
    "Delhi",
    "Jammu and Kashmir",
    "Ladakh",
    "Lakshadweep",
    "Puducherry",
  ];
  useEffect(() => {
    try {
      setCartItems(JSON.parse(localStorage.getItem("pf-cart") || "[]"));
    } catch {
      setCartItems([]);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadCheckoutAccount() {
      try {
        // 1. Get the current Supabase session
        const {
          data: { session },
          error: sessionError,
        } = await supabaseAuth.auth.getSession();

        if (sessionError) {
          console.error("Checkout session error:", sessionError.message);
          return;
        }

        if (!session?.access_token) {
          console.info(
            "No active Supabase session. Continuing as guest checkout.",
          );
          return;
        }

        // 2. Prepare authenticated API headers
        const headers = {
          Authorization: `Bearer ${session.access_token}`,
          "Content-Type": "application/json",
        };

        // 3. Load profile and saved addresses together
        const [profileResponse, addressResponse] = await Promise.all([
          fetch("/api/account/profile", {
            method: "POST",
            headers,
            cache: "no-store",
          }),
          fetch("/api/account/addresses", {
            method: "GET",
            headers,
            cache: "no-store",
          }),
        ]);

        // 4. Check API responses
        if (!profileResponse.ok) {
          console.error(
            "Profile API failed:",
            profileResponse.status,
            await profileResponse.text(),
          );
        }

        if (!addressResponse.ok) {
          console.error(
            "Address API failed:",
            addressResponse.status,
            await addressResponse.text(),
          );
        }

        // Continue if either API succeeded
        // Continue if either API succeeded
        let profileData: ProfileResponse = {};
        let addressData: AddressesResponse = {};

        if (profileResponse.ok) {
          profileData = (await profileResponse.json()) as ProfileResponse;
        }

        if (addressResponse.ok) {
          addressData = (await addressResponse.json()) as AddressesResponse;
        }

        if (!active) return;

        // 5. Read the saved customer profile
        const savedCustomer = profileData.profile ?? null;

        // 6. Read saved addresses
        const addresses: SavedAddress[] = Array.isArray(addressData.addresses)
          ? addressData.addresses
          : [];

        const savedAddress =
          addresses.find(
            (address) =>
              address.is_default === true || address.is_default === "true",
          ) ??
          addresses[0] ??
          null;

        // 7. Fill checkout fields without overwriting user-entered values
        setForm((current) => ({
          ...current,

          fullName: current.fullName || savedCustomer?.fullName || "",
          phone: current.phone || savedCustomer?.phone || "",
          email: current.email || savedCustomer?.email || "",

          line1: current.line1 || savedAddress?.line1 || "",
          line2: current.line2 || savedAddress?.line2 || "",
          area: current.area || savedAddress?.area || "",
          city: current.city || savedAddress?.city || "",
          state: current.state || savedAddress?.state || "",
          pincode: current.pincode || savedAddress?.pincode || "",
        }));
      } catch (error) {
        console.error("Could not load checkout account:", error);
        // Keep guest checkout available if account loading fails.
      }
    }

    void loadCheckoutAccount();

    return () => {
      active = false;
    };
  }, []);
  const pricedItems = cartItems.flatMap((item) => {
    const product = products.find((p) => p.slug === item.slug);
    const variant = product?.variants.find((v) => v.weight === item.weight);
    return product && variant && Number.isInteger(item.qty) && item.qty > 0
      ? [{ item, product, variant, lineTotal: variant.price * item.qty }]
      : [];
  });
  const estimate = pricedItems.reduce((sum, line) => sum + line.lineTotal, 0);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    line1: "",
    line2: "",
    area: "",
    city: "",
    state: "",
    pincode: "",
  });

  const field =
    (name: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement>) =>
      setForm((current) => ({ ...current, [name]: event.target.value }));

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    setShippingQuote(null);
    setShippingError("");

    const pincode = form.pincode.trim();

    if (!/^\d{6}$/.test(pincode) || cartItems.length === 0) {
      setShippingLoading(false);

      return () => {
        active = false;
        controller.abort();
      };
    }

    const cartKey = getCartKey(cartItems);

    setShippingLoading(true);

    const timeout = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/shipping/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          signal: controller.signal,
          body: JSON.stringify({
            pincode,
            items: cartItems.map((item) => ({
              slug: item.slug,
              weight: item.weight,
              quantity: item.qty,
            })),
          }),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            typeof data.error === "string"
              ? data.error
              : "Unable to calculate shipping for this PIN code.",
          );
        }

        if (
          typeof data.shippingCharge !== "number" ||
          !Number.isFinite(data.shippingCharge) ||
          data.shippingCharge < 0 ||
          typeof data.quoteToken !== "string" ||
          typeof data.courier !== "string"
        ) {
          throw new Error("The shipping service returned an invalid quote.");
        }

        if (!active) return;

        setShippingQuote({
          shippingCharge: data.shippingCharge,
          quoteToken: data.quoteToken,
          courier: data.courier,
          estimatedDays: data.estimatedDays ?? null,
          pincode,
          cartKey,
        });
      } catch (err) {
        if (!active || controller.signal.aborted) return;

        setShippingError(
          err instanceof Error ? err.message : "Unable to calculate shipping.",
        );
      } finally {
        if (active) setShippingLoading(false);
      }
    }, 400);

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [form.pincode, cartItems]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    let razorpayOpened = false;
    try {
      let items: Item[] = [];
      try {
        items = JSON.parse(localStorage.getItem("pf-cart") || "[]") as Item[];
      } catch {
        items = [];
      }
      if (!Array.isArray(items) || !items.length) {
        sessionStorage.removeItem(checkoutKeyStorage);
        setError("Your bag is empty. Add a pickle before checkout.");
        return;
      }

      const currentCartKey = getCartKey(items);

      if (
        !shippingQuote ||
        shippingQuote.pincode !== form.pincode.trim() ||
        shippingQuote.cartKey !== currentCartKey
      ) {
        setError(
          "Please wait for a valid shipping quote for your current cart and delivery PIN.",
        );
        return;
      }
      const idempotencyKey = idempotencyKeyForCart(items);
      const {
        data: { session },
        error: sessionError,
      } = await supabaseAuth.auth.getSession();

      if (sessionError) {
        setError(
          "Unable to verify your sign-in session. Please refresh and try again.",
        );
        return;
      }

      const checkoutHeaders: Record<string, string> = {
        "Content-Type": "application/json",
        "Idempotency-Key": idempotencyKey,
      };

      if (session?.access_token) {
        checkoutHeaders.Authorization = `Bearer ${session.access_token}`;
      }

      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: checkoutHeaders,
        body: JSON.stringify({
          customer: {
            fullName: form.fullName,
            phone: form.phone,
            email: form.email,
          },
          address: {
            line1: form.line1,
            line2: form.line2,
            area: form.area,
            city: form.city,
            state: form.state,
            pincode: form.pincode,
          },
          items: items.map(({ slug, weight, qty }) => ({
            slug,
            weight,
            quantity: qty,
          })),
          quoteToken: shippingQuote.quoteToken,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (
        response.status === 409 &&
        typeof data.error === "string" &&
        data.error.toLowerCase().includes("checkout has expired")
      ) {
        sessionStorage.removeItem(checkoutKeyStorage);
        setShippingQuote(null);

        setError(
          "Your previous checkout expired. Please refresh the shipping estimate and try again.",
        );

        return;
      }

      if (!response.ok) {
        setError(
          typeof data.error === "string"
            ? data.error
            : "Could not start checkout. Please check your details and try again.",
        );
        return;
      }
      const {
        orderId,
        orderNumber,
        accessToken,
        razorpayOrderId,
        keyId,
        amount,
        currency,
      } = data;
      if (
        typeof orderId !== "string" ||
        typeof orderNumber !== "string" ||
        typeof accessToken !== "string" ||
        typeof razorpayOrderId !== "string" ||
        typeof keyId !== "string" ||
        !Number.isFinite(amount) ||
        typeof currency !== "string"
      ) {
        setError(
          "The payment service returned an incomplete response. Please contact the business before retrying.",
        );
        return;
      }
      if (!(await loadRazorpay()) || !window.Razorpay) {
        setNotice(
          `Order ${orderNumber} was prepared, but the secure payment window could not load. Please contact us before retrying.`,
        );
        return;
      }
      const options: RazorpayOptions = {
        key: keyId,
        amount,
        currency,
        name: "Pickle Fusion",
        description: `Order ${orderNumber}`,
        order_id: razorpayOrderId,
        prefill: {
          name: form.fullName,
          email: form.email,
          contact: form.phone,
        },
        theme: { color: "#183b2b" },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (payment) => {
          setIsProcessingOrder(true);
          setBusy(true);
          setError("");
          setNotice("Verifying your payment…");
          try {
            const verify = await fetch("/api/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId,
                paymentId: payment.razorpay_payment_id,
                razorpayOrderId: payment.razorpay_order_id,
                signature: payment.razorpay_signature,
                accessToken,
              }),
            });
            const result = await verify.json().catch(() => ({}));

            if (
              !verify.ok ||
              result.orderNumber !== orderNumber ||
              !["PAID", "REFUND_PENDING"].includes(result.status)
            ) {
              setNotice("");
              setError(
                typeof result.error === "string"
                  ? result.error
                  : `Payment could not be confirmed. Please contact us with order ${orderNumber}.`,
              );
              setIsProcessingOrder(false);
              setBusy(false);
              return;
            }

            if (result.status === "REFUND_PENDING") {
              localStorage.removeItem("pf-cart");
              sessionStorage.removeItem(checkoutKeyStorage);
              window.dispatchEvent(new Event("cartchange"));

              setNotice(
                `Payment received for order ${orderNumber}, but the reserved stock is no longer available. A refund is pending. Please contact us before placing another order.`,
              );
              setBusy(false);
              return;
            }

            localStorage.removeItem("pf-cart");
            sessionStorage.removeItem(checkoutKeyStorage);
            window.dispatchEvent(new Event("cartchange"));
            router.push(
              `/order-success/${encodeURIComponent(orderNumber)}?orderId=${encodeURIComponent(orderId)}&accessToken=${encodeURIComponent(accessToken)}`,
            );
          } catch {
            setNotice("");
            setError(
              `We could not verify payment. Please contact the business with order ${orderNumber}.`,
            );
            setBusy(false);
          }
        },
      };
      trackGAEvent("add_payment_info", {
        currency,
        value: Number(amount) / 100,
        payment_type: "Razorpay",
      });

      new window.Razorpay(options).open();
      razorpayOpened = true;
      new window.Razorpay(options).open();
      razorpayOpened = true;
    } catch {
      setError("We could not connect to checkout. Please try again.");
    } finally {
      if (!razorpayOpened) {
        setBusy(false);
      }
    }
  };
  if (isProcessingOrder) {
    return <OrderProcessing />;
  }
  return (
    <main className="wrap page checkout-page">
      <p className="eyebrow">ALMOST THERE</p>
      <h1>Checkout</h1>
      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={submit}>
          <section>
            <h2>Contact details</h2>
            <label>
              Full name
              <input
                autoComplete="name"
                required
                minLength={2}
                maxLength={120}
                value={form.fullName}
                onChange={field("fullName")}
              />
            </label>
            <div className="checkout-fields">
              <label>
                Phone number
                <input
                  autoComplete="tel"
                  type="tel"
                  required
                  pattern="[+0-9 ()-]{10,20}"
                  value={form.phone}
                  onChange={field("phone")}
                />
              </label>
              <label>
                Email <small>(optional)</small>
                <input
                  autoComplete="email"
                  type="email"
                  value={form.email}
                  onChange={field("email")}
                />
              </label>
            </div>
          </section>
          <section>
            <h2>Delivery address</h2>
            <label>
              Address line 1
              <input
                autoComplete="address-line1"
                required
                minLength={3}
                maxLength={200}
                value={form.line1}
                onChange={field("line1")}
              />
            </label>
            <label>
              Address line 2 <small>(optional)</small>
              <input
                autoComplete="address-line2"
                maxLength={200}
                value={form.line2}
                onChange={field("line2")}
              />
            </label>
            <label>
              Area / landmark <small>(optional)</small>
              <input
                maxLength={120}
                value={form.area}
                onChange={field("area")}
              />
            </label>
            <div className="checkout-fields">
              <label>
                City
                <input
                  autoComplete="address-level2"
                  required
                  minLength={2}
                  value={form.city}
                  onChange={field("city")}
                />
              </label>
              <label>
                State
                <select
                  required
                  value={form.state}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      state: event.target.value,
                    }))
                  }
                  style={{
                    display: "block",
                    width: "100%",
                    marginTop: "7px",
                    padding: "12px",
                    border: "1px solid #ddd4c6",
                    borderRadius: "2px",
                    backgroundColor: "#fdfcf9",
                    color: form.state ? "#42382b" : "#81796b",
                    outlineColor: "#c3994c",
                    fontSize: "13px",
                    fontFamily: "inherit",
                    cursor: "pointer",
                  }}
                >
                  <option value="">Select state </option>
                  {indianStates.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                PIN code
                <input
                  autoComplete="postal-code"
                  inputMode="numeric"
                  required
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={form.pincode}
                  onChange={field("pincode")}
                />
              </label>
            </div>
          </section>
          {error && (
            <p role="alert" className="checkout-message error">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="checkout-message">
              {notice}
            </p>
          )}
          <button
            className="button primary checkout-submit"
            type="submit"
            disabled={busy}
          >
            {busy ? "Preparing secure payment…" : "Continue to secure payment"}
          </button>
        </form>
        <aside className="checkout-aside">
          <div className="checkout-summary checkout-summary-premium">
            <h2 className="checkout-summary-title">
              <span className="checkout-summary-title-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 21V11m0 4C5 15 4 10 4 5c5 0 9 2 8 10Zm0-1c0-5 3-8 8-9 1 6-2 10-8 10"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              Order summary
            </h2>

            {pricedItems.length ? (
              pricedItems.map(({ item, product, lineTotal }) => (
                <div
                  className="checkout-line checkout-line-premium"
                  key={`${item.slug}-${item.weight}`}
                >
                  <span>
                    <b>{product.name}</b>
                    <small>
                      {item.weight} · Qty {item.qty}
                    </small>
                  </span>
                  <strong>{money(lineTotal)}</strong>
                </div>
              ))
            ) : (
              <p className="checkout-empty">
                Your bag is empty. <Link href="/shop">Browse pickles</Link>.
              </p>
            )}

            <div className="checkout-total checkout-total-premium">
              <span>Product subtotal</span>
              <b>{money(estimate)}</b>
            </div>

            <div className="checkout-shipping checkout-shipping-premium">
              <span>Shipping</span>
              <b>
                {shippingLoading
                  ? "Calculating..."
                  : shippingQuote && shippingQuote.pincode === form.pincode
                    ? money(shippingQuote.shippingCharge)
                    : "--"}
              </b>
            </div>

            {shippingQuote &&
              shippingQuote.pincode === form.pincode &&
              shippingQuote.cartKey === getCartKey(cartItems) &&
              !shippingLoading && (
                <div className="checkout-courier-panel">
                  <span className="checkout-courier-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none">
                      <path
                        d="M3 6h11v12H3zM14 10h4l3 4v4h-7M7 18a2 2 0 1 0 4 0m6 0a2 2 0 1 0 4 0"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>

                  <div className="checkout-courier-details">
                    <p>
                      <span>Courier:</span>
                      <strong>
                        {shippingQuote.courier.replace(
                          /\s+\d+(?:\.\d+)?\s*(?:kg|g)\s*$/i,
                          "",
                        )}
                      </strong>
                    </p>

                    {shippingQuote.estimatedDays != null && (
                      <p>
                        <span>Estimated delivery:</span>
                        <strong>{shippingQuote.estimatedDays} days</strong>
                      </p>
                    )}
                  </div>
                </div>
              )}

            {shippingError && (
              <p className="checkout-estimate" role="alert">
                {shippingError}
              </p>
            )}

            <div className="checkout-grand-total">
              <span>Estimated total</span>
              <strong>
                {shippingQuote &&
                shippingQuote.pincode === form.pincode &&
                shippingQuote.cartKey === getCartKey(cartItems) &&
                !shippingLoading
                  ? money(estimate + shippingQuote.shippingCharge)
                  : money(estimate)}
              </strong>
            </div>
          </div>

          <div className="notice">
            <b>Secure payment</b>
            <p>
              Payment is processed through Razorpay. Your payment is only
              complete after the store verifies it.
            </p>
            <span>
              Questions?{" "}
              <a
                href={`https://wa.me/91${process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "8885851441"}`}
                target="_blank"
                rel="noreferrer"
              >
                Contact us on WhatsApp
              </a>
            </span>
          </div>
        </aside>
      </div>
      <style jsx>{`
        .checkout-layout {
          display: grid;
          grid-template-columns: minmax(0, 1.5fr) minmax(240px, 0.8fr);
          gap: 34px;
          align-items: start;
        }
        .checkout-form {
          padding: 28px;
          background: #fff;
          border: 1px solid #e8dfd1;
          box-shadow: 0 12px 30px #3927110a;
        }
        .checkout-form section + section {
          margin-top: 30px;
          padding-top: 25px;
          border-top: 1px solid #eee7dc;
        }
        .checkout-form h2,
        .checkout-summary h2 {
          font:
            600 22px "Playfair Display",
            serif;
          margin: 0 0 18px;
        }
        .checkout-form label {
          display: block;
          margin: 0 0 15px;
          font-size: 11px;
          font-weight: 700;
          color: #42382b;
        }
        .checkout-form label small {
          font-weight: 400;
          color: #81796b;
        }
        .checkout-form input {
          display: block;
          width: 100%;
          margin-top: 7px;
          padding: 12px;
          border: 1px solid #ddd4c6;
          border-radius: 2px;
          background: #fdfcf9;
          outline-color: #c3994c;
          font-size: 13px;
        }
        .checkout-fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }
        .checkout-fields:last-child {
          grid-template-columns: 1.1fr 1.1fr 0.8fr;
        }
        .checkout-aside {
          position: sticky;
          top: 100px;
          display: grid;
          gap: 15px;
        }
        .checkout-summary {
          padding: 22px;
          background: #fff;
          border: 1px solid #e3d9c7;
          box-shadow: 0 10px 25px #4733160a;
        }
        .checkout-summary h2 {
          font-size: 21px;
        }
        .checkout-line {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 0;
          border-top: 1px solid #eee7dc;
          font-size: 12px;
        }
        .checkout-line span {
          display: grid;
          gap: 4px;
        }
        .checkout-line small {
          color: #81796b;
          font-size: 10px;
        }
        .checkout-line strong {
          white-space: nowrap;
          color: #5b171b;
        }
        .checkout-total,
        .checkout-shipping {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          padding: 13px 0;
          border-top: 1px solid #ded4c2;
          font-size: 12px;
        }
        .checkout-shipping {
          padding-top: 0;
          color: #81796b;
          font-size: 11px;
        }
        .checkout-estimate,
        .checkout-empty {
          margin: 0;
          font-size: 10px;
          line-height: 1.6;
          color: #81796b;
        }
        .checkout-empty a {
          color: #183b2b;
          text-decoration: underline;
        }
        .checkout-aside .notice {
          border: 1px solid #e3d9c7;
        }
        .checkout-aside .notice span {
          font-size: 11px;
          color: #81796b;
        }
        .checkout-aside .notice a {
          color: #183b2b;
          text-decoration: underline;
        }
        .checkout-submit {
          width: 100%;
          margin-top: 8px;
        }
        .checkout-submit:disabled {
          opacity: 0.65;
          cursor: wait;
        }
        .checkout-message {
          padding: 13px;
          margin: 15px 0;
          background: #f3eedf;
          color: #42382b;
          font-size: 12px;
          line-height: 1.6;
        }
        .checkout-message.error {
          background: #fbefed;
          color: #752c2b;
        }
        .checkout-fineprint {
          font-size: 10px;
          line-height: 1.6;
          color: #81796b;
        }
        .checkout-page h1 {
          margin-bottom: 25px;
        }
        @media (max-width: 800px) {
          .checkout-layout {
            grid-template-columns: 1fr;
            gap: 18px;
          }
          .checkout-aside {
            position: static;
            grid-row: 1;
          }
          .checkout-form {
            padding: 20px;
          }
          .checkout-fields:last-child {
            grid-template-columns: 1fr 1fr;
          }
          .checkout-fields:last-child label:last-child {
            grid-column: 1/-1;
          }
        }
        @media (max-width: 390px) {
          .checkout-fields,
          .checkout-fields:last-child {
            grid-template-columns: 1fr;
          }
          .checkout-fields:last-child label:last-child {
            grid-column: auto;
          }
        }
      `}</style>
    </main>
  );
}
