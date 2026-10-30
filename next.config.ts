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
  },
};

export default config;