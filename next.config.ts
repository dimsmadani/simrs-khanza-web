import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["node:sqlite"],
  experimental: {
    cpus: 1,
    workerThreads: false,
    webpackBuildWorker: false,
    webpackMemoryOptimizations: true,
    optimizePackageImports: ["lucide-react"],
  },
  webpack: (config, { dev }) => {
    if (dev) {
      // Hindari PackFileCacheStrategy ArrayBuffer OOM pada laptop RAM 8 GB
      config.cache = false;
    }
    return config;
  },
};

export default nextConfig;
