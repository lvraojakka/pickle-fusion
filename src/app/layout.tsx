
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
    locale: "en_IN",
    siteName: "Pickle Fusion",
    title: "Pickle Fusion | Authentic Homemade Andhra Pickles",
    description:
      "Explore traditional homemade Andhra pickles from Pickle Fusion, Vijayawada. Discover authentic flavors and order online.",
    url: siteUrl,
  },

  twitter: {
    card: "summary_large_image",
    title: "Pickle Fusion | Authentic Homemade Andhra Pickles",
    description:
      "Discover traditional homemade Andhra pickles from Pickle Fusion, Vijayawada.",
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
