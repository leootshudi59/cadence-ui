import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // PLACEHOLDER: Unsplash CDN, used only for mocked trip destination
    // photos (see lib/api/mocks.ts). Revisit once a real image strategy
    // (licensing, storage, per-trip upload) lands.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
};

export default nextConfig;
