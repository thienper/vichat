import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Emit a self-contained production build for minimal Docker images.
  output: "standalone",
};

export default nextConfig;
