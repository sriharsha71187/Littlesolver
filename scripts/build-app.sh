#!/usr/bin/env bash
# Builds the static copy of LittleSolver that ships inside the Android and iOS apps (into out/).
# The games, progress and skills all run on the phone; only family sync and hints call the live site.
# It edits the working tree (drops the API routes, makes the app the start page), so it runs on a
# throwaway checkout: CI, or pass --here to confirm you mean the current folder.
set -euo pipefail
cd "$(dirname "$0")/.."
if [ "${CI:-}" != "true" ] && [ "${1:-}" != "--here" ]; then
  echo "Run this on a throwaway checkout (CI does), or pass --here." >&2; exit 1
fi
rm -rf src/app/api out .next
# The marketing pages (and the placeholder pricing) stay on the website only; app stores reject
# placeholder plans, and the app opens straight on the museum.
rm -rf src/app/how-it-works src/app/parents src/app/pricing
# The app opens straight on the front desk, not the website's landing page.
cat > src/app/page.tsx <<'TSX'
import App from "@/components/App";

export default function Start() {
  return <App />;
}
TSX
# A static export needs the manifest route marked static (the website build must not have it).
echo 'export const dynamic = "force-static";' >> src/app/manifest.ts
APP_EXPORT=1 NEXT_PUBLIC_APP=1 NEXT_PUBLIC_API_BASE="${API_BASE:-https://littlesolver.vercel.app}" npx next build
rm -f out/sw.js
echo "Static app ready in out/"
