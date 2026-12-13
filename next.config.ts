import type { NextConfig } from "next";

// APP_EXPORT=1 (scripts/build-app.sh) builds the static copy that goes inside the Android and iOS apps.
const app = process.env.APP_EXPORT === "1";

const nextConfig: NextConfig = app
  ? { output: "export", images: { unoptimized: true } }
  : {
      cacheComponents: true,
      partialPrefetching: true,
      redirects() {
        return [{ source: "/parent", destination: "/play/parent", permanent: false }];
      },
    };

export default nextConfig;
