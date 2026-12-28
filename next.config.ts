import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // PGlite loads its own WebAssembly files, so Node must load it instead of the bundler.
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default nextConfig;
