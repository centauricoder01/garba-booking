import type { NextConfig } from "next";

// Cache Components is off on purpose: every page here is a staff page that
// reads a login session or live database rows, so each request renders fresh.
const nextConfig: NextConfig = {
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
