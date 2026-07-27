import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    // Ignore type check errors for compile speed
    ignoreBuildErrors: true,
  },
  eslint: {
    // Ignore ESLint warnings/errors during production compilation
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
