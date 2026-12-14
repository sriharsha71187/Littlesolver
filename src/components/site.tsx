/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { Jar } from "./exhibits";

// The signature: every section is a numbered room, labelled like a museum sign.

// Inside the phone apps the marketing pages (how it works, parents, pricing) are left out of the
// bundle, so the only site page there (the privacy policy) gets a plain bar back to the museum.
const IN_APP = process.env.NEXT_PUBLIC_APP === "1";

export function SiteNav() {
  if (IN_APP) {
    return (
      <header className="s-nav sign">
        <div className="s-wrap s-nav-in">
          <Link href="/play" className="s-logo" aria-label="Back to the museum"><img src="/brand/sol-lockup.svg" alt="LittleSolver" width={189} height={34} /></Link>
          <Link href="/play" className="s-btn small">Back<span className="long"> to the museum</span></Link>
        </div>
      </header>
    );
  }
  return (
    <header className="s-nav sign">
      <div className="s-wrap s-nav-in">
        <Link href="/" className="s-logo" aria-label="LittleSolver home"><img src="/brand/sol-lockup.svg" alt="LittleSolver" width={189} height={34} /></Link>
        <nav aria-label="Main">
          <Link href="/how-it-works">How it works</Link>
          <Link href="/parents">For parents</Link>
          <Link href="/pricing">Pricing</Link>
        </nav>
        <Link href="/play" className="s-btn small">Open<span className="long"> the museum</span></Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  if (IN_APP) {
    return (
      <footer className="s-foot sign">
        <div className="s-wrap s-foot-in">
          <nav aria-label="Footer">
            <Link href="/play">Open the museum</Link>
            <Link href="/play/settings">Settings</Link>
          </nav>
          <small>3D objects: Microsoft Fluent Emoji (MIT). No ads, no tracking, no accounts.</small>
        </div>
      </footer>
    );
  }
  return (
    <footer className="s-foot sign">
      <div className="s-wrap s-foot-in">
        <div><b className="s-logo"><img src="/brand/sol-lockup.svg" alt="LittleSolver" width={189} height={34} /></b><p>A daily 15-minute puzzle museum for kids aged 7 to 14.</p></div>
        <nav aria-label="Footer">
          <Link href="/how-it-works">How it works</Link>
          <Link href="/parents">For parents</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/play">Open the museum</Link>
          <Link href="/play/settings">Settings</Link>
          <Link href="/privacy">Privacy policy</Link>
          <a href="mailto:saaketafinstock@gmail.com">Contact us</a>
        </nav>
        <small>3D objects: Microsoft Fluent Emoji (MIT). No ads, no tracking cookies, no accounts.</small>
      </div>
    </footer>
  );
}

export function Hero() {
  return (
    <section className="s-hero terr">
      <div className="s-wrap s-hero-in">
        <div className="s-hero-copy">
          <h1>A puzzle museum that changes every day</h1>
          <p>Each visit starts with a real-world problem, then two puzzle rooms. About 15 minutes, then the museum closes until tomorrow.</p>
          <div className="s-ctas">
            <Link href="/play" className="s-btn">Start today&apos;s visit</Link>
            <Link href="/how-it-works" className="s-link">How a visit works</Link>
          </div>
          <p className="s-meta">Ages 7 to 14. Over 100 games. No account. Free in early access.</p>
        </div>
        <div className="s-exhibit" aria-label="The first exhibit of today's visit, guessing how many marbles are in a jar">
          <div className="s-ex-wall">
            <div className="placard"><span className="no">Exhibit 1</span><h2>Guess the jar</h2><p>How many marbles? Don&apos;t count them all.</p></div>
            <div className="plinth"><Jar count={112} palette={0} seed="site-hero" /></div>
          </div>
          <div className="s-ex-deck">
            <span className="push" aria-hidden="true">Lock it in</span>
            <div className="readout"><b>90</b><i className="s-slider" aria-hidden="true"><i /></i></div>
            <div className="hintrow"><div className="line quiet">Guess first, then lock it in.</div><span className="hintbtn" aria-hidden="true">Hint</span></div>
          </div>
        </div>
      </div>
    </section>
  );
}

const GALLERIES = [
  { n: 9, min: 7, name: "Problem solving", what: "Plan a picnic on a budget, run a lemonade stand, get the pets across a river, find a lost dog from clues, split the bill. Real problems in a few steps.", img: "light-bulb" },
  { n: 10, min: 5, name: "Money and choices", what: "Find the better deal, give the right change, split pocket money between spend, save and share.", img: "coin" },
  { n: 1, min: 4, name: "Estimating", what: "Guess a jar, then the big ones: how many balls fit in a bus? Break it into steps you can guess.", img: "magnifier" },
  { n: 2, min: 6, name: "Numbers", what: "Share pizzas fairly or level a scale. Real numbers, real leftovers.", img: "balance-scale" },
  { n: 11, min: 5, name: "Data detective", what: "Read a class survey chart, build one from the votes, and catch a chart that's trying to fool you.", img: "books" },
  { n: 5, min: 5, name: "Logic and patterns", what: "Crack a number machine's secret rule, or work out who has which pet from clues.", img: "gear" },
  { n: 12, min: 5, name: "Fair or not?", what: "Fix an unfair spinner, pick the bag with the best chance, share the chores evenly.", img: "dice" },
  { n: 6, min: 5, name: "Shapes and space", what: "Turn and fit pieces into a crate with no gaps.", img: "basket" },
  { n: 13, min: 5, name: "Build and fix", what: "Test a paper plane, a bridge, a broken torch. Change one thing, test again.", img: "tool" },
  { n: 3, min: 5, name: "How the world works", what: "Predict and run a melting, drying or sprouting race, then explain why.", img: "test-tube" },
  { n: 14, min: 5, name: "Real or fake?", what: "Spot the warning signs in a message, pick who would really know, decide before you share.", img: "speech-balloon" },
  { n: 15, min: 6, name: "Challenge", what: "Contest-style puzzles for ages 10 to 14: magic squares, matchstick sums, folding cubes, weighing coins, truth-tellers and fibbers.", img: "crown" },
  { n: 4, min: 5, name: "AI skills", what: "Catch an AI's mistakes, fix bad training data, see how chat AI picks its next word, spot chatbot red flags, use AI to learn rather than copy.", img: "robot" },
];

export function HowItWorks({ full = false }: { full?: boolean }) {
  return (
    <section className="s-sec" id="how">
      <div className="s-wrap">
        <h2>Thirteen kinds of room, three a day, then the museum closes</h2>
        <p className="s-lede">Each day opens with a problem-solving room, then two of the others in a random order, about 15 minutes in all, and never the same rooms two days running. Memory and focus games are there in free play too. A visit has an end. Kids leave on a high instead of scrolling for more, and a new floor is waiting tomorrow.</p>
        <div className="s-plan">
          {GALLERIES.map((g, i) => (
            <article key={g.n} className={`s-room r${g.n}`}>
              <b>{i + 1}</b>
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
            <figure><img src="/site/ai.webp" alt="The AI wing: decide who should do each job" /><figcaption>Me, AI, a tool or a grown-up? Run the plan and see.</figcaption></figure>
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
          <h2>Every exhibit is the same three moves</h2>
          <ol className="rules">
            <li><b>1</b><div><strong>Guess first</strong><span>A quick hunch before working it out. Estimating is a skill, so we practise it daily.</span></div></li>
            <li><b>2</b><div><strong>Try it with your hands</strong><span>Mostly building, sorting, dragging and testing. Very little multiple choice.</span></div></li>
            <li><b>3</b><div><strong>Hint, not answer</strong><span>Stuck kids tap Hint for one small clue. The exhibit checks the work and shows what happened.</span></div></li>
          </ol>
        </div>
        <div className="s-sol">
          <div className="s-handset" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M9 4c-3 1-5 4-4 8 2 7 8 13 15 15 4 1 7-1 8-4l-5-4-3 2c-3-1-6-4-7-7l2-3z" fill="var(--ink)" /></svg></div>
          <h3>Hints that never give it away</h3>
          <p>There&apos;s no chatty mascot. When a child is stuck, a small Hint button gives one short clue, a little more specific each time.</p>
          <p className="s-quote">&ldquo;Try counting just one row.&rdquo;</p>
          <p>A hint never says the answer. The exhibit itself checks the work. If the AI ever tries to give an answer away, a filter swaps in a prepared clue.</p>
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
          <h2>Kids will grow up with AI, so here they learn when and how to use it</h2>
          <p className="s-lede light">In the AI wing, kids plan real projects and decide which jobs to keep for themselves, which to give an AI, and which need a calculator or a grown-up. Then they practise asking a picture AI clearly, and see that anything they leave out, it guesses.</p>
          <ul className="s-list light">
            <li>Who should do it: feelings, choices and learning stay yours</li>
            <li>Ask it well: say what, where and how many, or AI guesses</li>
            <li>The rule machine: find a rule from examples, the way AI learns</li>
          </ul>
        </div>
        <div className="s-ai-card">
          <div className="job miss">
            <p>Say what you love about Grandma</p>
            <div className="owners" aria-hidden="true">
              {[["brain", "Me"], ["robot", "AI helper"], ["adult", "A grown-up"], ["tool", "A plain tool"]].map(([i, n]) => <span key={n} className={n === "AI helper" ? "on" : ""}><img src={`/exhibits/${i}.webp`} alt="" />{n}</span>)}
            </div>
            <small className="res">It reads like a card for anyone. Only you know what you feel.</small>
          </div>
          <p className="s-caption">Give a job to the wrong helper and the plan shows what happens.</p>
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
          <h2>Pitched to their age, then tuned to how they actually do</h2>
          <p className="s-lede">Age sets the starting point. Each skill then moves on its own: smooth day, a step harder; tough day with lots of clues, a step easier. No scores, no ranks, nothing for kids to lose.</p>
        </div>
        <div className="s-levels">
          {[["Estimating", 3, "Jar of 70 to 140"], ["Number sense", 4, "4 pizzas, 7 friends"], ["How the world works", 2, "3-lane races"], ["AI skills", 3, "5 jobs to plan"]].map(([n, l, ex]) => (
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
                <li><b>Number sense</b>: fair sharing, remainders, balancing</li>
                <li><b>Logic and space</b>: finding a rule from examples, reasoning from clues, fitting shapes</li>
                <li><b>Memory and focus</b>: holding a path in mind, searching carefully</li>
                <li><b>How the world works</b>: predicting, testing and explaining heat, water and growth</li>
                <li><b>AI skills</b>: deciding when AI should help, asking it clearly, and how AI learns from examples</li>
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
        <h2>Free while the museum is in early access</h2>
        <p className="s-lede">We&apos;re still building floors and listening to families. Plans and prices will be announced before anything changes, and nothing will ever be charged without a grown-up choosing it.</p>
        <div className="s-prices">
          <article className="on">
            <small>Now</small><h3>Early access</h3><b className="s-price">Free</b>
            <ul><li>A new floor every day</li><li>Every kind of room and every game</li><li>Hints that never give the answer</li><li>The visitor log</li></ul>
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

// Home page: just enough to understand it and start.
const HOME_ROOMS: [string, string][] = [
  ["light-bulb", "Problem solving"], ["coin", "Money"], ["magnifier", "Estimating"], ["balance-scale", "Numbers"], ["books", "Data"], ["gear", "Logic"],
  ["dice", "Fair or not?"], ["basket", "Shapes"], ["tool", "Build and fix"], ["test-tube", "How things work"], ["speech-balloon", "Real or fake?"], ["robot", "Using AI"], ["crown", "Challenge"],
];
export function HomeRooms() {
  return (
    <section className="s-sec h-rooms">
      <div className="s-wrap">
        <h2>A new floor every day</h2>
        <p className="s-lede">Three rooms a day from thirteen kinds, over 100 games in all, never the same mix twice in a row.</p>
        <ul className="h-room-row">
          {HOME_ROOMS.map(([img, name]) => <li key={name}><img src={`/exhibits/${img}.webp`} alt="" /><span>{name}</span></li>)}
        </ul>
        <Link href="/how-it-works" className="h-more">See every room</Link>
      </div>
    </section>
  );
}
export function HomeParents() {
  return (
    <section className="s-sec alt h-parents">
      <div className="s-wrap">
        <h2>For grown-ups</h2>
        <div className="h-points">
          <div><h3>It ends</h3><p>About 15 minutes, then the museum closes. No endless feed.</p></div>
          <div><h3>Hints, not answers</h3><p>Kids try first. A hint gives one small clue, never the answer.</p></div>
          <div><h3>Private</h3><p>No account, no email, no ads. Progress stays on your device.</p></div>
        </div>
        <Link href="/parents" className="h-more">More for parents</Link>
      </div>
    </section>
  );
}
