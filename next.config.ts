import type { NextConfig } from "next";

const supabaseHost = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL) : null;

const nextConfig: NextConfig = {
  // Every page carries a per-request CSP nonce, so rendering is dynamic; shared data is
  // cached explicitly in src/lib/server/data.ts.
  poweredByHeader: false,
  // The share images read their font and pictures from disk, so a host has to ship them with the server.
  outputFileTracingIncludes: { "/**": ["./assets/**/*"] },
  allowedDevOrigins: ["127.0.0.1"],
  experimental: { serverActions: { bodySizeLimit: "1mb" } },
  images: {
    qualities: [75, 85],
    remotePatterns: supabaseHost
      ? [{ protocol: supabaseHost.protocol.replace(":", "") as "http" | "https", hostname: supabaseHost.hostname, pathname: "/storage/v1/object/public/gift-assets/**" }]
      : [],
  },
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self \"https://api.cashfree.com\" \"https://sandbox.cashfree.com\" \"https://payments.cashfree.com\" \"https://buymeacoffee.com\")" },
        { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
      ],
    }];
  },
};
export default nextConfig;
