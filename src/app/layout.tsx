import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";
import RegisterSW from "@/components/RegisterSW";
import CloudSync from "@/components/CloudSync";
import Analytics from "@/components/Analytics";

const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display" });
const body = Figtree({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "LittleSolver",
  description: "Five new hands-on puzzle games every day for kids aged 7 to 14, plus over 100 to play any time.",
  appleWebApp: { capable: true, title: "LittleSolver", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f3ea",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}<RegisterSW /><CloudSync /><Analytics /></body>
    </html>
  );
}
