import type { NextConfig } from "next";

// Every page is generated from files in knowledge/ at build time, so the
// request-time caching features are switched off.
// The site is exported as plain files. BASE_PATH is set when it is served from
// a subfolder, such as /abroad-ground.
const basePath = process.env.BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  env: { NEXT_PUBLIC_BASE_PATH: basePath, BUILD_DAY: new Date().toISOString().slice(0, 10) },
  cacheComponents: false,
  partialPrefetching: false,
  turbopack: {
    root: import.meta.dirname,
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
