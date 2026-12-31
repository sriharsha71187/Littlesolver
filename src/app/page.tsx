import BigName from "@/components/BigName";
import TryJar from "@/components/TryJar";
import { HomeParents, HomeRooms, ScienceLabs, SiteFooter, SiteNav } from "@/components/site";
import "./home.css";

export default function Landing() {
  return (
    <div className="site home-site at-top">
      <SiteNav />
      <main>
        <BigName />
        <TryJar />
        <HomeRooms />
        <ScienceLabs />
        <HomeParents />
      </main>
      <SiteFooter />
    </div>
  );
}
