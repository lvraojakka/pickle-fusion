import type { NextConfig } from "next";

const config: NextConfig = {
  devIndicators: false,
  experimental: {
    cpus: 1,
    workerThreads: false,
  },
};

export default config;