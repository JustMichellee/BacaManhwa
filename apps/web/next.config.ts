import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@bacamanhwa/adapters", "@bacamanhwa/db"],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

