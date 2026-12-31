// End-to-end tests across browsers and screen sizes. Locally (LOCAL=1) every project runs on Chromium
// with the device's size; in GitHub Actions the real engines run: Chromium, Firefox and WebKit (Safari).
import { defineConfig, devices } from "@playwright/test";

const local = !!process.env.LOCAL;
const on = (d: (typeof devices)[string]) => (local ? { ...d, browserName: "chromium" as const, defaultBrowserType: "chromium" as const } : d);

export default defineConfig({
  testDir: "e2e",
  timeout: 150_000,
  fullyParallel: true,
  workers: process.env.CI ? 3 : 4,
  reporter: [["list"], ["json", { outputFile: "e2e-results/results.json" }]],
  use: { baseURL: "http://localhost:3100", trace: "off", screenshot: "only-on-failure" },
  outputDir: "e2e-results/artifacts",
  projects: [
    { name: "desktop-chrome", use: on({ ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } }) },
    { name: "desktop-firefox", use: {
      ...on({ ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 } }),
      // Firefox without a window has no 3D on a machine with no graphics card, so the labs couldn't start.
      // In CI it opens a real window on a virtual screen (xvfb-run in e2e.yml) and draws 3D in software.
      ...(local ? {} : { headless: false, launchOptions: { firefoxUserPrefs: { "webgl.disabled": false, "webgl.force-enabled": true } } }),
    } },
    { name: "desktop-safari", use: on({ ...devices["Desktop Safari"], viewport: { width: 1280, height: 800 } }) },
    { name: "iphone-se", use: on(devices["iPhone SE"]) },
    { name: "iphone-15-pro-max", use: on(devices["iPhone 15 Pro Max"]) },
    { name: "pixel-7", use: on(devices["Pixel 7"]) },
    { name: "galaxy-s9", use: on(devices["Galaxy S9+"]) },
    { name: "ipad-mini", use: on(devices["iPad Mini"]) },
  ],
  webServer: [
    { command: "node e2e/fake-kv.js", port: 3200, reuseExistingServer: true },
    { command: "npx next start -p 3100", port: 3100, reuseExistingServer: true, env: { KV_REST_API_URL: "http://localhost:3200", KV_REST_API_TOKEN: "test" } },
  ],
});
