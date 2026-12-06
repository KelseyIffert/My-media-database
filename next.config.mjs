import path from "node:path";

/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["node:sqlite"],
  devIndicators: false,
  allowedDevOrigins: [
    "7cemrbkg2c-3000.agent37.app",
    "pv-1703917dc7f9-agent37-3460af17-3b90-439b-a051-bbbc7f4a6bc0.freebuff.site",
  ],
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      "@": path.resolve(process.cwd(), "src"),
    };
    return config;
  },
};

export default nextConfig;
