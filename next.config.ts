import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    // Always defined, so Next.js inlines it and drops the e2e test hooks from normal builds.
    NEXT_PUBLIC_E2E: process.env.NEXT_PUBLIC_E2E === "1" ? "1" : "0",
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
