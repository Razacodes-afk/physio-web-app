import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // M2: route protection lives in src/proxy.ts (Next.js 16 Proxy replaces middleware).
  // Cache Components disabled so auth/session reads stay fully dynamic per request.
  cacheComponents: false,
  outputFileTracingExcludes: {
    "*": ["./data/**", "./uploads/**", "./backups/**", "./.env*", "./.git/**"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: { bodySizeLimit: "12mb" },
  },
  async rewrites() {
    return [{ source: "/uploads/:path*", destination: "/api/uploads/:path*" }];
  },
};

export default nextConfig;