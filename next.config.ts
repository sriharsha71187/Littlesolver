import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  redirects() {
    return [{ source: "/parent", destination: "/play/parent", permanent: false }];
  },
};

export default nextConfig;
