
import type { Metadata } from "next";
import { Cormorant_Garamond } from "next/font/google";
import "./styles.css";
import { StoreHeader, StoreFooter } from "@/components/store";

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
  url: "https://www.picklefusion.in/",
  siteName: "Pickle Fusion",
  title: "Pickle Fusion | Where Spice Meets Bite",
  description:
    "Authentic homemade Andhra pickles. Every jar, a family recipe.",
  images: [
    {
      url: "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/og-image.png",
      secureUrl:
        "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/og-image.png",
      width: 1200,
      height: 630,
      type: "image/png",
      alt: "Pickle Fusion - Authentic Veg and Non-Veg Pickles",
    },
  ],
},

twitter: {
  card: "summary_large_image",
  title: "Pickle Fusion | Where Spice Meets Bite",
  description:
    "Authentic homemade Andhra pickles from Vijayawada.",
  images: [
    "https://qhnwafzxowetkukdzkeq.supabase.co/storage/v1/object/public/carousel-images/og-image.png",
  ],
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
    <html lang="en-IN">
      <body className={cormorant.variable}>
        <StoreHeader />
        {children}
        <StoreFooter />
      </body>
    </html>
  );
}
