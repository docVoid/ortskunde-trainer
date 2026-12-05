import type { NextConfig } from "next";
import { securityHeaders } from "./src/lib/securityHeaders";

const isDevelopment = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  images: { unoptimized: true },
  trailingSlash: true,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders(isDevelopment) },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
};

export default nextConfig;
