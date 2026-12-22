import type { Metadata } from "next";
import { Cormorant_Garamond } from "next/font/google";
import "./styles.css";
import { StoreHeader, StoreFooter } from "@/components/store";
import StoreChrome from "@/components/store-chrome";
import GoogleAnalytics from "@/components/google-analytics";
import WhatsAppFloat from "@/components/whatsapp-float";
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.picklefusion.in"
).replace(/\/+$/, "");

const localBusinessSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["OnlineStore", "FoodEstablishment"],
      "@id": `${siteUrl}/#organization`,
      name: "Pickle Fusion",
      url: siteUrl,
      image:
        "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/og-image-wa.jpg",
      description:
        "Authentic homemade veg and non-veg Andhra pickles handcrafted in small batches in Vijayawada and delivered across India.",
      servesCuisine: "Andhra, Indian",
      priceRange: "₹₹",
      telephone: "+918885851441",
      sameAs: ["https://www.instagram.com/picklefusion.in"],
      address: {
        "@type": "PostalAddress",
        addressLocality: "Vijayawada",
        addressRegion: "Andhra Pradesh",
        addressCountry: "IN",
      },
      areaServed: [
        {
          "@type": "City",
          name: "Vijayawada",
        },
        {
          "@type": "Country",
          name: "India",
        },
      ],
      openingHoursSpecification: [
        {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
          ],
          opens: "09:00",
          closes: "19:00",
        },
      ],
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "Customer Service",
        email: "picklefusion.store@gmail.com",
        telephone: "+918885851441",
        areaServed: "IN",
        availableLanguage: ["English", "Telugu"],
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        "@id": `${siteUrl}/refund-policy#return-policy`,
        applicableCountry: "IN",
        merchantReturnLink: `${siteUrl}/refund-policy`,
      },
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: "Pickle Fusion",
      inLanguage: "en-IN",
      publisher: {
        "@id": `${siteUrl}/#organization`,
      },
    },
  ],
};

const ogImage =
  "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/og-image-wa.jpg";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "Best Homemade Andhra Pickles Online | Vijayawada - Pickle Fusion",
    template: "%s | Pickle Fusion",
  },

  description:
    "Order the best homemade Andhra pickles online from Pickle Fusion, Vijayawada. Traditional small-batch mango (avakaya), gongura, chicken & prawns pickles delivered across India.",

  applicationName: "Pickle Fusion",

  keywords: [
    "best pickles online",
    "best home pickles in Vijayawada",
    "homemade Andhra pickles",
    "Vijayawada pickles online",
    "authentic Andhra pickles",
  ],

  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "Pickle Fusion",
    title: "Pickle Fusion | Best Homemade Andhra Pickles in Vijayawada",
    description:
      "Authentic small-batch homemade veg & non-veg Andhra pickles from Vijayawada. Delivered across India.",
    images: [
      {
        url: ogImage,
        secureUrl: ogImage,
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "Pickle Fusion - Best Homemade Veg and Non-Veg Andhra Pickles in Vijayawada",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Pickle Fusion | Best Homemade Andhra Pickles in Vijayawada",
    description:
      "Authentic homemade veg & non-veg Andhra pickles handcrafted in Vijayawada and delivered across India.",
    images: [ogImage],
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

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{
  var t=localStorage.getItem('admin-theme');
  document.documentElement.setAttribute('data-theme',t==='dark'?'dark':'light');
}catch(e){}})();`,
          }}
        />
      </head>

      <body className={cormorant.variable}>
        <GoogleAnalytics />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(localBusinessSchema).replace(
              /</g,
              "\\u003c",
            ),
          }}
        />

        <StoreChrome header={<StoreHeader />} footer={<StoreFooter />}>
          {children}
        </StoreChrome>

        <WhatsAppFloat />
      </body>
    </html>
  );
}
