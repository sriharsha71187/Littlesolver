import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteNav } from "@/components/site";

export const metadata: Metadata = { title: "Privacy policy, LittleSolver" };

// Plain-language policy. Keep it in step with the Google Play Data safety form and the App Store privacy labels.
export default function Privacy() {
  return (
    <div className="site">
      <SiteNav />
      <main className="s-page">
        <section className="s-sec">
          <div className="s-wrap policy">
            <h1>Privacy policy</h1>
            <p className="s-lede">LittleSolver is for children aged 7 to 14. We collect as little as we can, we never sell or share it, and there are no ads, no tracking cookies and no profiles. Last updated December 14, 2026.</p>

            <h3>What stays on the device</h3>
            <p>A nickname, a badge, the child&apos;s age (to pitch puzzles), puzzle levels, days played, game results and settings. This lives in the browser or app on that device. Grown-ups can erase it any time in <Link href="/play/settings">Settings</Link>.</p>

            <h3>Family sync (optional, off by default)</h3>
            <p>A grown-up can turn on sync in <Link href="/play/sync">Sync devices</Link>. A copy of the data listed above is then kept on our server so other devices with the same family code can share it. There is no account, email or password: the family code is the only key. We store the code only in a scrambled (hashed) form.</p>
            <ul>
              <li>Purpose: only to sync progress between your devices. Not used for ads, profiling or anything else.</li>
              <li>Sharing: never shared or sold. It is held by our storage provider (Upstash, on our hosting provider Vercel) only to run the service.</li>
              <li>Deletion: &ldquo;Delete the synced copy&rdquo; removes it at once for every device. Copies unused for 400 days are deleted automatically.</li>
              <li>Security: sent over encrypted connections (HTTPS). Wrong codes are limited to stop guessing. If a code was shared by mistake, make a new one from the same page.</li>
              <li>We ask children to use a made-up nickname rather than their real name, so the synced copy doesn&apos;t identify anyone.</li>
            </ul>

            <h3>Hints</h3>
            <p>When a child taps Hint, a short description of the puzzle on screen may be sent to an AI model (through OpenRouter) to word the hint. The nickname, age and any other details are never sent, providers are told not to store or train on it, and we don&apos;t keep it. If the AI is unavailable, a built-in hint is shown instead.</p>

            <h3>Anonymous usage counts (website only)</h3>
            <p>On littlesolver.app we count visits and a few actions, such as which games are started and finished, the level they were played at, and the age picked when setting up. This uses Vercel Web Analytics, which sets no cookies, stores nothing on the device and keeps no record of who anyone is: visitors are counted from a scrambled value that resets every day. We never send the nickname, badge, family code or anything a child types. The Android and iOS apps send none of this.</p>

            <h3>What we never collect</h3>
            <p>Real names, photos, voice, contact details, location, contacts, advertising IDs or device identifiers beyond a random number that tells your own synced devices apart.</p>

            <h3>Parents&apos; rights</h3>
            <p>You can review the data on the device on the <Link href="/play/parent">grown-ups&apos; page</Link>, erase it in Settings, and delete the synced copy in Sync devices. For anything else, contact us at <a href="mailto:saaketafinstock@gmail.com">saaketafinstock@gmail.com</a>.</p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
