import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The API routes read the exported model with fs at runtime, so ship it with them.
  outputFileTracingIncludes: {
    "/api/**": ["./data/model.json", "./data/trains.json"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
