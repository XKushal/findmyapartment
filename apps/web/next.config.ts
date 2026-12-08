import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    tsconfigPath: "tsconfig.build.json",
  },
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
