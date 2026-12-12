import type { Metadata } from "next";
import { HowItWorks, Rules, SiteFooter, SiteNav } from "@/components/site";

export const metadata: Metadata = { title: "How it works, LittleSolver" };

export default function Page() {
  return (
    <div className="site">
      <SiteNav />
      <main className="s-page">
        <HowItWorks full />
        <Rules />
      </main>
      <SiteFooter />
    </div>
  );
}
