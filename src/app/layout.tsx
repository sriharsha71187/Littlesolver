import type { Metadata, Viewport } from "next";
import { Overpass, Atkinson_Hyperlegible } from "next/font/google";
import "./globals.css";

const overpass = Overpass({ subsets: ["latin"], weight: ["500", "600", "800"], variable: "--font-overpass" });
const atkinson = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-atkinson" });

export const metadata: Metadata = {
  title: "LittleSolver",
  description: "A 15-minute daily visit to a hands-on puzzle museum for kids aged 8 to 10.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f4b4b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${overpass.variable} ${atkinson.variable}`}>
      <body className="terr">{children}</body>
    </html>
  );
}
