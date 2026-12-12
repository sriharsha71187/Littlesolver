import type { Metadata } from "next";
import { Parents, Adapts, SiteFooter, SiteNav } from "@/components/site";

export const metadata: Metadata = { title: "For parents, LittleSolver" };

export default function Page() {
  return (
    <div className="site">
      <SiteNav />
      <main className="s-page">
        <Parents full />
        <Adapts />
      </main>
      <SiteFooter />
    </div>
  );
}
