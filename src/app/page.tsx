import { Adapts, AiLiteracy, Cta, Hero, HowItWorks, Parents, Pricing, Rules, SiteFooter, SiteNav } from "@/components/site";

export default function Landing() {
  return (
    <div className="site">
      <SiteNav />
      <main>
        <Hero />
        <HowItWorks />
        <Rules />
        <AiLiteracy />
        <Adapts />
        <Parents />
        <Pricing />
        <Cta />
      </main>
      <SiteFooter />
    </div>
  );
}
