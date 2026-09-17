import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emit a self-contained production build for minimal Docker images.
  output: "standalone",
  async rewrites() {
    const apiUrl = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001").replace(/\/+$/, "");
    return [
      {
        source: "/api/v1/:path*",
        destination: `${apiUrl}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
