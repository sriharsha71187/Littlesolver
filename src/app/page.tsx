import { Hero, HomeParents, HomeRooms, SiteFooter, SiteNav } from "@/components/site";

export default function Landing() {
  return (
    <div className="site">
      <SiteNav />
      <main>
        <Hero />
        <HomeRooms />
        <HomeParents />
      </main>
      <SiteFooter />
    </div>
  );
}
