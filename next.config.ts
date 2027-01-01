import type { NextConfig } from "next";

const config: NextConfig = {
  turbopack: { root: import.meta.dirname },
  devIndicators: false,
  // Lets the dev server be opened through the kankan preview URL.
  allowedDevOrigins: ["mac-mini.tail96e2f6.ts.net"],
  // The local database loads its own .wasm files. It is never used on Vercel.
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingExcludes: { "/*": ["node_modules/@electric-sql/**", ".data/**", "test-results/**"] },
  experimental: {
    // Room for a product photo; the browser shrinks it first. Vercel allows 4.5 MB.
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default config;
