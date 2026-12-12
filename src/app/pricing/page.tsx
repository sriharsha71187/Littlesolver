import type { Metadata } from "next";
import { Pricing, Cta, SiteFooter, SiteNav } from "@/components/site";

export const metadata: Metadata = { title: "Pricing, LittleSolver" };

export default function Page() {
  return (
    <div className="site">
      <SiteNav />
      <main className="s-page">
        <Pricing />
        <Cta />
      </main>
      <SiteFooter />
    </div>
  );
}
