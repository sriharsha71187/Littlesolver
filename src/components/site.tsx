/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { LABS, TOPICS } from "@/labs/info";
import { PlayStore } from "./PlayStore";

// The marketing site's shared sections.

export function SiteNav() {
  return (
    <header className="s-nav sign">
      <div className="s-wrap s-nav-in">
        <Link href="/" className="s-logo" aria-label="Figurd home"><img src="/brand/figurd-lockup.svg" alt="Figurd" width={132} height={34} /></Link>
        <nav aria-label="Main">
          <Link href="/how-it-works">How it works</Link>
          <Link href="/parents">For parents</Link>
          <Link href="/pricing">Pricing</Link>
        </nav>
        <Link href="/play" className="s-btn small">Play<span className="long"> now</span></Link>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="s-foot sign">
      <div className="s-wrap s-foot-in">
        <div><b className="s-logo"><img src="/brand/figurd-lockup.svg" alt="Figurd" width={132} height={34} /></b><p>Five new puzzle games every day for kids aged 7 to 14+, plus over 100 more and 25 science labs to play any time.</p><PlayStore /></div>
        <nav aria-label="Footer">
          <Link href="/how-it-works">How it works</Link>
          <Link href="/parents">For parents</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/play">Play now</Link>
          <Link href="/play/settings">Settings</Link>
          <Link href="/privacy">Privacy policy</Link>
        </nav>
        <small>3D objects: Microsoft Fluent Emoji (MIT). No ads, no tracking cookies, no accounts.</small>
      </div>
    </footer>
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
  { n: 3, min: 5, name: "How the world works", what: "Predict and run a melting, drying or sprouting race, then see what really happens.", img: "test-tube" },
  { n: 14, min: 5, name: "Real or fake?", what: "Spot the warning signs in a message, pick who would really know, decide before you share.", img: "speech-balloon" },
  { n: 15, min: 6, name: "Challenge", what: "Contest-style puzzles for ages 10 to 14+: magic squares, matchstick sums, folding cubes, weighing coins, truth-tellers and fibbers.", img: "crown" },
  { n: 4, min: 5, name: "AI skills", what: "Catch an AI's mistakes, fix bad training data, see how chat AI picks its next word, spot chatbot red flags, use AI to learn rather than copy.", img: "robot" },
];

// Reads the app's own lab list, so names, pictures and counts always match the app.
export function ScienceLabs({ full = false }: { full?: boolean }) {
  const shown = full ? LABS : ["lift", "moon", "mud"].map((id) => LABS.find((l) => l.id === id)!);
  const topics = full ? TOPICS.map((t) => ({ name: t.name, labs: shown.filter((l) => l.topic === t.id) })) : [{ name: "", labs: shown }];
  return (
    <section className="s-sec s-science" id="science">
      <div className="s-wrap">
        <h2>{LABS.length} science labs to build, launch and light up</h2>
        <p className="s-lede">Each lab is a real problem to solve in 3D, with five levels. A short explainer shows the idea first, and kids can skip it. They try something, watch what happens, and change it.</p>
        {topics.map((t) => (
          <div key={t.name}>
            {t.name && <h3 className="s-h3 s-topic">{t.name}</h3>}
            <ul className={full ? "s-labs all" : "s-labs"}>
              {t.labs.map((l) => <li key={l.id}><img src={`/labs/${l.id}.webp`} alt="" width={480} height={300} loading="lazy" /><b>{l.name}</b><span>{l.card}</span></li>)}
            </ul>
          </div>
        ))}
        {full ? <p className="s-lede s-after">The labs sit beside the five daily games, open any time. They earn skill points of their own.</p> : <Link href="/how-it-works#science" className="h-more">See all {LABS.length} labs</Link>}
      </div>
    </section>
  );
}

export function HowItWorks({ full = false }: { full?: boolean }) {
  return (
    <section className="s-sec" id="how">
      <div className="s-wrap">
        <h2>Thirteen kinds of game, five new ones every day</h2>
        <p className="s-lede">Each day, 5 games are picked at random from over 100, never two of the same kind, so one day mixes different kinds of thinking. Kids play them in any order. When the 5 are done, free play has every game, any time, including memory and focus games.</p>
        <div className="s-plan">
          {GALLERIES.map((g, i) => (
            <article key={g.n} className={`s-room r${g.n}`}>
              <b>{i + 1}</b>
              <h3>{g.name}</h3>
              <p>{g.what}</p>
              <img src={`/exhibits/${g.img}.webp`} alt="" />
            </article>
          ))}
        </div>
        {full && (
          <div className="s-shots">
            <figure><img src="/site/warm.webp" alt="An estimating game: how many things are in the jar?" /><figcaption>Guess first. The slider locks before any counting.</figcaption></figure>
            <figure><img src="/site/core.webp" alt="A numbers game: put weights on the scale until it is level" /><figcaption>Try it with your hands. Weigh, check, undo.</figcaption></figure>
            <figure><img src="/site/ai.webp" alt="An AI game: decide who should do each job" /><figcaption>Me, AI, a tool or a grown-up? Run the plan and see.</figcaption></figure>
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
          <h2>Every game is the same three moves</h2>
          <ol className="rules">
            <li><b>1</b><div><strong>Guess first</strong><span>A quick hunch before working it out. Estimating is a skill, so we practise it daily.</span></div></li>
            <li><b>2</b><div><strong>Try it with your hands</strong><span>Mostly building, sorting, dragging and testing. Very little multiple choice.</span></div></li>
            <li><b>3</b><div><strong>Hint, not answer</strong><span>Stuck kids tap Hint for one small clue. The game checks the work and shows what happened.</span></div></li>
          </ol>
        </div>
        <div className="s-sol">
          <img className="s-hint-img" src="/exhibits/light-bulb.webp" alt="" width={56} height={56} />
          <h3>Hints that never give it away</h3>
          <p>There&apos;s no chatty mascot. When a child is stuck, a small Hint button gives one short clue, a little more specific each time.</p>
          <p className="s-quote">&ldquo;Try counting just one row.&rdquo;</p>
          <p>A hint never says the answer. The game itself checks the work. If the AI ever tries to give an answer away, a filter swaps in a prepared clue.</p>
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
          <p className="s-lede light">In the AI games, kids plan real projects and decide which jobs to keep for themselves, which to give an AI, and which need a calculator or a grown-up. Then they practise asking a picture AI clearly, and see that anything they leave out, it guesses.</p>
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
          <p className="s-lede">Age sets the starting point. Each skill then moves on its own: smooth day, a step harder; tough day with lots of clues, a step easier. Kids collect skill points and badges along the way, and a missed day takes nothing away.</p>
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
        <h2>Five games a day, then off the screen with something to talk about</h2>
        <div className="s-cards">
          <article><h3>A weekly view, not a leaderboard</h3><p>See how many days they played this week, how often they solve each kind of puzzle, and where each skill is pitched.</p></article>
          <article><h3>A question for dinner</h3><p>The grown-ups&apos; page has a question to ask at the table, so the thinking carries on after the screen is off.</p></article>
          <article><h3>Private by design</h3><p>No account, email or photo from your child. Progress stays on the device unless you turn on family sync. Hints may use AI, which gets a short puzzle description, never a name.</p></article>
          <article><h3>A daily set that ends</h3><p>Five games a day, a clear finish line. Missed days never reset anything, and rest days are part of the plan.</p></article>
        </div>
        {full && (
          <div className="s-two" style={{ marginTop: 40 }}>
            <figure className="s-shot-one"><img src="/site/parent.webp" alt="The grown-ups' page, with example data" /></figure>
            <div>
              <h3 className="s-h3">What your child practises</h3>
              <ul className="s-list">
                <li><b>Problem solving</b>: planning, budgeting and choosing in real situations</li>
                <li><b>Estimating</b> and checking how close a guess was</li>
                <li><b>Number sense</b>: fair sharing, remainders, balancing</li>
                <li><b>Logic and space</b>: finding a rule from examples, reasoning from clues, fitting shapes</li>
                <li><b>Memory and focus</b>: holding a path in mind, searching carefully</li>
                <li><b>How the world works</b>: predicting and testing heat, water and growth</li>
                <li><b>Science labs</b>: changing one thing at a time, and seeing why it worked</li>
                <li><b>AI skills</b>: deciding when AI should help, asking it clearly, and how AI learns from examples</li>
              </ul>
              <h3 className="s-h3">Privacy, plainly</h3>
              <p className="s-lede">We built Figurd to collect as little as possible about children, in line with the US children&apos;s privacy rule (COPPA, as updated in 2025). You can erase everything on a device from Settings at any time.</p>
              <Link href="/play/parent" className="s-btn">Open the grown-ups&apos; page</Link>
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
        <h2>Figurd is free</h2>
        <p className="s-lede">Every game and every science lab, on the web and on Android. If that ever changes we&apos;ll say so first, and nothing will ever be charged without a grown-up choosing it.</p>
        <div className="s-prices">
          <article className="on">
            <h3>Everything in Figurd</h3><b className="s-price">Free</b>
            <ul><li>5 new games every day</li><li>Free play with every game</li><li>{LABS.length} science labs</li><li>Hints that never give the answer</li><li>The grown-ups&apos; page</li></ul>
            <Link href="/play" className="s-btn">Play today&apos;s games</Link>
            <PlayStore />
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
        <div><h2>Today&apos;s 5 games are ready</h2><p>No sign-up. Sit with them for the first one.</p></div>
        <Link href="/play" className="s-btn">Play today&apos;s games</Link>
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
        <h2>Thirteen kinds of thinking</h2>
        <p className="s-lede">Each day&apos;s five are picked at random from over 100 games, so every day is a new mix. Free play has all of them, any time.</p>
        <ul className="h-room-row">
          {HOME_ROOMS.map(([img, name]) => <li key={name}><img src={`/exhibits/${img}.webp`} alt="" /><span>{name}</span></li>)}
        </ul>
        <Link href="/how-it-works" className="h-more">See every kind of game</Link>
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
          <div><h3>A clear finish</h3><p>Five games a day, then done. No endless feed.</p></div>
          <div><h3>Hints, not answers</h3><p>Kids try first. A hint gives one small clue, never the answer.</p></div>
          <div><h3>Private</h3><p>No account, no email, no ads. Progress stays on your device.</p></div>
        </div>
        <Link href="/parents" className="h-more">More for parents</Link>
      </div>
    </section>
  );
}
