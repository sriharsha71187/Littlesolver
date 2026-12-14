import type { NextConfig } from "next";

// APP_EXPORT=1 (scripts/build-app.sh) builds the static copy that goes inside the Android and iOS apps.
const app = process.env.APP_EXPORT === "1";

const nextConfig: NextConfig = app
  ? { output: "export", images: { unoptimized: true } }
  : {
      // Analytics only run in builds made on Vercel, so local runs and tests send nothing.
      env: { NEXT_PUBLIC_ANALYTICS: process.env.VERCEL === "1" ? "1" : "0" },
      cacheComponents: true,
      partialPrefetching: true,
      redirects() {
        return [{ source: "/parent", destination: "/play/parent", permanent: false }];
      },
    };

export default nextConfig;
