/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Jar } from "./exhibits";

// The signature: every section is a numbered room, labelled like a museum sign.
function Room({ n, light, children }: { n: number; light?: boolean; children: React.ReactNode }) {
  return <p className={`s-room-tag ${light ? "light" : ""}`}><b>{n}</b>{children}</p>;
}

export function SiteNav() {
  return (
    <header className="s-nav sign">
      <div className="s-wrap s-nav-in">
        <Link href="/" className="s-logo"><span aria-hidden="true">L</span>LittleSolver</Link>
        <nav aria-label="Main">
          <Link href="/how-it-works">How it works</Link>
          <Link href="/parents">For parents</Link>
          <Link href="/pricing">Pricing</Link>
        </nav>
        <Link href="/play" className="s-btn small">Open the museum</Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="s-foot sign">
      <div className="s-wrap s-foot-in">
        <div><b className="s-logo"><span aria-hidden="true">L</span>LittleSolver</b><p>A daily 15-minute puzzle museum for kids aged 7 to 11.</p></div>
        <nav aria-label="Footer">
          <Link href="/how-it-works">How it works</Link>
          <Link href="/parents">For parents</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/play">Open the museum</Link>
          <Link href="/play/settings">Settings and privacy</Link>
        </nav>
        <small>3D objects: Microsoft Fluent Emoji (MIT). No ads, no tracking, no accounts for children.</small>
      </div>
    </footer>
  );
}

export function Hero() {
  return (
    <section className="s-hero terr">
      <div className="s-wrap s-hero-in">
        <div className="s-hero-copy">
          <h1>A puzzle museum for kids that opens a new floor every day</h1>
          <p>Fifteen minutes of estimating, fair sharing, testing how the world works and catching an AI&apos;s mistakes. For ages 7 to 11, pitched to each child.</p>
          <div className="s-ctas">
            <Link href="/play" className="s-btn">Start today&apos;s visit</Link>
            <Link href="/how-it-works" className="s-link">How a visit works</Link>
          </div>
          <p className="s-meta">No account for kids · Free during early access</p>
        </div>
        <div className="s-exhibit" aria-label="The first exhibit of today's visit, guessing how many marbles are in a jar">
          <div className="s-ex-wall">
            <div className="placard"><span className="no">Exhibit 1</span><h2>Guess the jar</h2><p>How many marbles? Don&apos;t count them all.</p></div>
            <div className="plinth"><Jar count={112} palette={0} seed="site-hero" /></div>
          </div>
          <div className="s-ex-deck">
            <span className="push" aria-hidden="true">Lock it in</span>
            <div className="readout"><b>90</b><i className="s-slider" aria-hidden="true"><i /></i></div>
            <div className="line"><b>Sol, your audio guide</b>Guess first. Press me if you want a trick.</div>
          </div>
        </div>
      </div>
    </section>
  );
}

const GALLERIES = [
  { n: 1, min: 3, name: "Warm-up", what: "Estimate a jar, a tray, a crowd. Lock in a guess, then see how close you got.", img: "magnifier" },
  { n: 2, min: 6, name: "Core puzzle", what: "Share pizzas fairly, level a scale, find more than one way. Real numbers, real leftovers.", img: "balance-scale" },
  { n: 3, min: 4, name: "Lab wing", what: "Pick a door. Run a melting, drying or sprouting race, or teach and test an AI.", img: "test-tube" },
  { n: 4, min: 2, name: "Exit", what: "Stamp the passport, open the gift shop, take home a question for dinner.", img: "gift" },
];

export function HowItWorks({ full = false }: { full?: boolean }) {
  return (
    <section className="s-sec" id="how">
      <div className="s-wrap">
        <Room n={1}>How a visit works</Room>
        <h2>Four galleries, fifteen minutes, then the museum closes</h2>
        <p className="s-lede">A visit has an end. Kids leave on a high instead of scrolling for more, and a new floor is waiting tomorrow.</p>
        <div className="s-plan">
          {GALLERIES.map((g) => (
            <article key={g.n} className={`s-room r${g.n}`}>
              <b>{g.n}</b>
              <h3>{g.name}<span>{g.min} min</span></h3>
              <p>{g.what}</p>
              <img src={`/exhibits/${g.img}.webp`} alt="" />
            </article>
          ))}
        </div>
        {full && (
          <div className="s-shots">
            <figure><img src="/site/warm.webp" alt="The warm-up: estimate how many things are in the jar" /><figcaption>Guess first. The slider locks before any counting.</figcaption></figure>
            <figure><img src="/site/core.webp" alt="The core puzzle at the museum" /><figcaption>Try it with your hands. Cut, deal, weigh, undo.</figcaption></figure>
            <figure><img src="/site/ai.webp" alt="The AI wing: spot the sorter's mistake" /><figcaption>Catch the slip. Very sure is not the same as right.</figcaption></figure>
          </div>
        )}
      </div>
    </section>
  );
}

export function Rules() {
  return (
    <section className="s-sec alt">
      <div className="s-wrap s-two">
        <div>
          <Room n={2}>Thinking, not tapping</Room>
          <h2>Every exhibit is the same three moves</h2>
          <ol className="rules">
            <li><b>1</b><div><strong>Guess first</strong><span>A quick hunch before working it out. Estimating is a skill, so we practise it daily.</span></div></li>
            <li><b>2</b><div><strong>Try it with your hands</strong><span>Mostly building, sorting, dragging and testing. Very little multiple choice.</span></div></li>
            <li><b>3</b><div><strong>Say why</strong><span>Kids explain in their own words. Sol asks one follow-up question, like a good teacher would.</span></div></li>
          </ol>
        </div>
        <div className="s-sol">
          <div className="s-handset" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M9 4c-3 1-5 4-4 8 2 7 8 13 15 15 4 1 7-1 8-4l-5-4-3 2c-3-1-6-4-7-7l2-3z" fill="var(--ink)" /></svg></div>
          <h3>Meet Sol, the audio guide</h3>
          <p>Sol only speaks when a child picks up the handset, and only after they&apos;ve had a go. One short clue at a time, getting a little more specific each time.</p>
          <p className="s-quote">&ldquo;Try counting just one row.&rdquo;</p>
          <p>Sol never says the answer and never says right or wrong. The exhibit itself checks the work. If the AI ever tries to give an answer away, a filter swaps in a prepared clue.</p>
        </div>
      </div>
    </section>
  );
}

export function AiLiteracy() {
  return (
    <section className="s-sec dark sign">
      <div className="s-wrap s-two">
        <div>
          <Room n={3} light>The AI wing</Room>
          <h2>Kids will grow up with AI, so here they learn to check it</h2>
          <p className="s-lede light">The AI wing has a sorter that is very sure and sometimes wrong, and a chatbot that sounds smart and slips up. Kids find the mistake, fix it, and see how more examples change what a model does.</p>
          <ul className="s-list light">
            <li>Spot the slip: confidence is not correctness</li>
            <li>Teach the sorter: examples shape a model</li>
            <li>Check the chatbot: verify before you trust</li>
          </ul>
        </div>
        <div className="s-ai-card">
          <div className="bot"><img src="/exhibits/robot.webp" alt="" /><b>HelperBot</b><small>Always 100% sure</small></div>
          <div className="bubble">A week has 7 days.</div>
          <div className="bubble picked">A spider has 6 legs.</div>
          <div className="bubble">Bees make honey.</div>
          <p className="s-caption">One of these is wrong. Kids tap it and type the fix.</p>
        </div>
      </div>
    </section>
  );
}

export function Adapts() {
  return (
    <section className="s-sec">
      <div className="s-wrap s-two">
        <div>
          <Room n={4}>Grows with your child</Room>
          <h2>Pitched to their age, then tuned to how they actually do</h2>
          <p className="s-lede">Age sets the starting point. Each skill then moves on its own: smooth day, a step harder; tough day with lots of clues, a step easier. No scores, no ranks, nothing for kids to lose.</p>
        </div>
        <div className="s-levels">
          {[["Estimating", 3, "Jar of 70 to 140"], ["Number sense", 4, "4 pizzas, 7 friends"], ["How the world works", 2, "3-lane races"], ["AI skills", 3, "Two slips to catch"]].map(([n, l, ex]) => (
            <div key={n as string}><b>{n}</b><div className="meter">{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= (l as number) ? "on" : ""} />)}</div><span>{ex}</span></div>
          ))}
          <p className="s-caption">Example levels from the grown-ups&apos; log.</p>
        </div>
      </div>
    </section>
  );
}

export function Parents({ full = false }: { full?: boolean }) {
  return (
    <section className="s-sec alt" id="parents">
      <div className="s-wrap">
        <Room n={5}>For grown-ups</Room>
        <h2>Fifteen minutes, then off the screen with something to talk about</h2>
        <div className="s-cards">
          <article><h3>A visitor log, not a leaderboard</h3><p>See what they tried this week, where each skill is pitched, and an idea in their own words.</p></article>
          <article><h3>A question for dinner</h3><p>Every day ends with one question built from that day&apos;s puzzle, so the thinking carries on at the table.</p></article>
          <article><h3>Private by design</h3><p>No account, email or photo from your child. Progress stays in the browser. The AI coach gets a short puzzle description, never a name.</p></article>
          <article><h3>A visit that ends</h3><p>One floor a day, about 15 minutes. Missed days never reset anything, and rest days are part of the plan.</p></article>
        </div>
        {full && (
          <div className="s-two" style={{ marginTop: 40 }}>
            <figure className="s-shot-one"><img src="/site/parent.webp" alt="The grown-ups' visitor log" /></figure>
            <div>
              <h3 className="s-h3">What your child practises</h3>
              <ul className="s-list">
                <li><b>Estimating</b> and checking how close a guess was</li>
                <li><b>Number sense</b>: fair sharing, remainders, balancing, more than one way</li>
                <li><b>How the world works</b>: predicting, testing and explaining heat, water and growth</li>
                <li><b>AI skills</b>: spotting confident mistakes, teaching with examples, checking a chatbot</li>
                <li><b>Explaining</b>: saying why, in their own words, after every exhibit</li>
              </ul>
              <h3 className="s-h3">Privacy, plainly</h3>
              <p className="s-lede">We built LittleSolver to collect as little as possible about children, in line with the US children&apos;s privacy rule (COPPA, as updated in 2025). You can erase everything on a device from Settings at any time.</p>
              <Link href="/play/parent" className="s-btn">Open the visitor log</Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section className="s-sec" id="pricing">
      <div className="s-wrap">
        <Room n={6}>Pricing</Room>
        <h2>Free while the museum is in early access</h2>
        <p className="s-lede">We&apos;re still building floors and listening to families. Plans and prices will be announced before anything changes, and nothing will ever be charged without a grown-up choosing it.</p>
        <div className="s-prices">
          <article className="on">
            <small>Now</small><h3>Early access</h3><b className="s-price">Free</b>
            <ul><li>A new floor every day</li><li>All four galleries and both lab wings</li><li>Sol, the clue-only coach</li><li>The visitor log</li></ul>
            <Link href="/play" className="s-btn">Start today&apos;s visit</Link>
          </article>
          <article>
            <small>Later</small><h3>Family plan</h3><b className="s-price">To be announced</b>
            <ul><li>Several children on one device</li><li>Weekly email for grown-ups</li><li>Printable take-home puzzles</li><li>More floors and themes</li></ul>
            <span className="s-tbd">Placeholder: details not decided yet</span>
          </article>
          <article>
            <small>Later</small><h3>Schools</h3><b className="s-price">To be announced</b>
            <ul><li>Class view for teachers</li><li>Lesson ideas for each floor</li><li>No student accounts needed</li></ul>
            <span className="s-tbd">Placeholder: details not decided yet</span>
          </article>
        </div>
      </div>
    </section>
  );
}

export function Cta() {
  return (
    <section className="s-cta sign">
      <div className="s-wrap s-cta-in">
        <div><h2>Today&apos;s floor is open</h2><p>About fifteen minutes, no sign-up. Sit with them for the first visit.</p></div>
        <Link href="/play" className="s-btn">Start today&apos;s visit</Link>
      </div>
    </section>
  );
}
