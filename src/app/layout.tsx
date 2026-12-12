import type { Metadata } from "next";
import { Cormorant_Garamond } from "next/font/google";
import "./styles.css";
import { StoreHeader, StoreFooter } from "@/components/store";
import StoreChrome from "@/components/store-chrome";
import GoogleAnalytics from "@/components/google-analytics";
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

const ogImage =
  "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/og-image-wa.jpg";

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "OnlineStore",
  "@id": `${siteUrl}/#organization`,
  name: "Pickle Fusion",
  url: siteUrl,
  description:
    "Authentic homemade Andhra veg and non-veg pickles from Vijayawada, India.",
  sameAs: ["https://www.instagram.com/picklefusion.in"],
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "Customer Service",
    email: "picklefusion.store@gmail.com",
    telephone: "+918885851441",
  },
  hasMerchantReturnPolicy: {
    "@type": "MerchantReturnPolicy",
    "@id": `${siteUrl}/refund-policy#return-policy`,
    applicableCountry: "IN",
    merchantReturnLink: `${siteUrl}/refund-policy`,
  },
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),

  title: {
    default: "Pickle Fusion | Authentic Homemade Andhra Pickles",
    template: "%s | Pickle Fusion",
  },

  description:
    "Discover authentic homemade Andhra pickles from Pickle Fusion, Vijayawada. Explore traditional mango, gongura and other flavorful pickles. Order online across India.",

  applicationName: "Pickle Fusion",

  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "Pickle Fusion",
    title: "Pickle Fusion | Where Spice Meets Bite",
    description:
      "Authentic homemade Andhra pickles. Every jar, a family recipe.",
    images: [
      {
        url: ogImage,
        secureUrl: ogImage,
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "Pickle Fusion - Authentic Veg and Non-Veg Pickles",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Pickle Fusion | Where Spice Meets Bite",
    description: "Authentic homemade Andhra pickles from Vijayawada.",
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
            __html: JSON.stringify(organizationSchema).replace(/</g, "\\u003c"),
          }}
        />

        <StoreChrome header={<StoreHeader />} footer={<StoreFooter />}>
          {children}
        </StoreChrome>
      </body>
    </html>
  );
}
