import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";
import RegisterSW from "@/components/RegisterSW";
import CloudSync from "@/components/CloudSync";
import Analytics from "@/components/Analytics";

const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display" });
const body = Figtree({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body" });

const description = "Five new hands-on puzzle games every day for kids aged 7 to 14+, plus over 100 more and 25 science labs to play any time.";
const share = { url: "/site/share.png", width: 1200, height: 630, alt: "Figurd in big letters with puzzle pieces living in them. Five new puzzle games every day." };
export const metadata: Metadata = {
  metadataBase: new URL("https://www.figurd.app"),
  title: "Figurd",
  description,
  openGraph: { type: "website", siteName: "Figurd", title: "Figurd", description, images: [share] },
  twitter: { card: "summary_large_image", title: "Figurd", description, images: [share] },
  appleWebApp: { capable: true, title: "Figurd", statusBarStyle: "default" },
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
