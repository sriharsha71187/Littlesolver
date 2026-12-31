import type { Metadata } from "next";
import { HowItWorks, Rules, ScienceLabs, SiteFooter, SiteNav } from "@/components/site";

export const metadata: Metadata = { title: "How it works, Figurd" };

export default function Page() {
  return (
    <div className="site">
      <SiteNav />
      <main className="s-page">
        <HowItWorks full />
        <ScienceLabs full />
        <Rules />
      </main>
      <SiteFooter />
    </div>
  );
}
