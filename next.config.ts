import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
  // Ensure proper static file handling
  serverExternalPackages: ['socket.io'],
  webpack: (config, { dev }) => {
    if (dev) {
      // Disable webpack HMR since we're using nodemon
      config.watchOptions = {
        ignored: ['**/*'],
      };
    }
    return config;
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
