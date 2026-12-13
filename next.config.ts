
import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,

  experimental: {
    cpus: 1,
    workerThreads: false,
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "qhnwafzxowetkukdzkeq.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],

    // Generate WebP instead of multiple formats.
    formats: ["image/webp"],

    // Balance image quality and file size.
    qualities: [75],

    // Cache optimized images for 31 days.
    minimumCacheTTL: 2678400,

    // Limit responsive image variants.
    deviceSizes: [
      360,
      640,
      750,
      828,
      1080,
      1200,
      1920,
    ],

    imageSizes: [
      64,
      96,
      128,
      256,
      384,
    ],
  },
};

export default config;
