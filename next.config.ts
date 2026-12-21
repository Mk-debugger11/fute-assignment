import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The Docker image needs only the traced files, not all of node_modules.
  output: process.env.BUILD_STANDALONE ? "standalone" : undefined,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
