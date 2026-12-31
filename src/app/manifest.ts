import type { MetadataRoute } from "next";

// Makes Figurd installable: "Add to home screen" on Android, and the base for the Play Store app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/play",
    name: "Figurd",
    short_name: "Figurd",
    description: "Five new puzzle games every day for kids aged 7 to 14+, with over 100 more and 25 science labs to play any time.",
    start_url: "/play",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f3ea",
    theme_color: "#f7f3ea",
    categories: ["education", "kids", "games"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
