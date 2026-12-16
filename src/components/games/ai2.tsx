"use client";
/* eslint-disable @next/next/no-img-element */
// More AI room screens: catch the slips, fix the training data, see how prediction and
// recommendations work, ask good questions, stay safe. Every answer is tapped, flipped, placed or dragged.
import { useState } from "react";
import {
  answersOf, fairMissing, LEARN_THINGS, runsOf, showVal, suggestion, TAGS,
  type FairP, type LabelsP, type LearnP, type NextP, type PixelsP, type PredictP, type RedP, type SlipP, type SuggestP, type SumsP, type SummaryP, type ToolP, type TreeP,
} from "@/lib/ai2";
import { SolLine } from "../parts";
import { Finish, Hint, pic, Room, type Done } from "./kit";
import { Facts } from "./solve";
import { useCheck } from "./solve2";
import { MonsterPic, SortGame } from "./world";

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const toggle = (xs: number[], i: number) => (xs.includes(i) ? xs.filter((x) => x !== i) : [...xs, i]);

/* ---------- Spot the slip ---------- */
export function SlipGame({ p, onDone }: { p: SlipP; onDone: Done }) {
  const c = useCheck();
  const [on, setOn] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const wrong = p.lines.map((l, i) => (l.wrong ? i : -1)).filter((i) => i >= 0);
  function check() {
    c.tried();
    const missed = wrong.filter((i) => !on.includes(i)).length, extra = on.filter((i) => !p.lines[i].wrong).length;
    if (!missed && !extra) { setShown(true); return; }
    c.setSay(missed && extra ? `You marked a true line, and missed ${plural(missed, "mistake")}.` : missed ? `There ${missed === 1 ? "is" : "are"} still ${plural(missed, "mistake")} you haven't spotted.` : "One of the lines you marked is actually true.");
  }
  return (
    <Room top title="Spot the slip" line="An AI answered this question. It sounds sure of itself, but it made mistakes. Tap every line that's wrong."
      deck={c.ok ? (
        <Finish summary={`All ${plural(wrong.length, "slip")} caught.`} situation={`Checked an AI answer to "${p.q}".`} prompt="How would you check an AI's answer next time?" good={c.tries <= 1 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {shown ? <SolLine text={wrong.map((i) => p.lines[i].fix).join(" ")} /> : c.say ? <SolLine text={c.say} /> : <Hint situation={`AI answer to "${p.q}": ${p.lines.map((l) => l.text).join(" ")}`} idle="Read each line on its own. Could you check it in a book?" onClue={c.clue} />}
          <div className="ctl">{shown ? <button className="go grow" onClick={() => c.setOk(true)}>Done</button> : <button className="go grow" onClick={check} disabled={!on.length}>These are wrong</button>}</div>
        </>
      )}>
      <div className="rl-msg me"><img src={pic("speech-balloon")} alt="" /><p>{p.q}</p></div>
      <article className="rl-post"><header><img src={pic("robot")} alt="" />AI helper</header>
        {p.lines.map((l, i) => <button key={l.text} className={`${on.includes(i) ? "on" : ""} ${shown && l.wrong ? "fixed" : ""}`} aria-pressed={on.includes(i)} disabled={shown} onClick={() => { setOn(toggle(on, i)); c.setSay(""); }}>{l.text}</button>)}
      </article>
    </Room>
  );
}

/* ---------- Check its working ---------- */
export function SumsGame({ p, onDone }: { p: SumsP; onDone: Done }) {
  const c = useCheck();
  const [stage, setStage] = useState<"find" | "fix">("find");
  const [picked, setPicked] = useState<number | null>(null);
  const S = p.steps[p.bad];
  function choose(i: number) {
    c.tried(); setPicked(i);
    if (i === p.bad) { c.setSay(""); setStage("fix"); return; }
    c.setSay(i < p.bad ? `Step ${i + 1} is right. Check it again with the step before.` : `Step ${i + 1} is wrong, but only because an earlier step went wrong first. Find the first one.`);
  }
  function fix(v: number) { if (v === S.right) return c.setOk(true); c.tried(); c.setSay(`${showVal(v, S.unit)} isn't right either. Work it out from the step before.`); }
  return (
    <Room top title="Check its working" line={stage === "find" ? "An AI solved this problem step by step. One step goes wrong and the rest carry the mistake on. Tap the first wrong step." : `Step ${p.bad + 1} is the slip. What should it say?`}
      deck={c.ok ? (
        <Finish summary={`Step ${p.bad + 1} should be ${showVal(S.right, S.unit)}, not ${showVal(S.shown, S.unit)}. Everything after it was wrong too.`} situation="Found and fixed a mistake in an AI's working." prompt="Why check each step, not just the final answer?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`${p.problem} Steps: ${p.steps.map((s) => s.text).join(" ")}`} idle="Check each step using only the step before it." onClue={c.clue} />}
          {stage === "fix" && <div className="ms-money">{p.choices.map((v) => <button key={v} onClick={() => fix(v)}>{showVal(v, S.unit)}</button>)}</div>}
        </>
      )}>
      <div className="rl-msg me"><img src={pic("speech-balloon")} alt="" /><p>{p.problem}</p></div>
      <ul className="rl-tasks">{p.steps.map((s, i) => <li key={i}><button className={picked === i && stage === "fix" ? "on" : ""} disabled={stage === "fix"} onClick={() => choose(i)}><b className="n">{i + 1}</b><span><b>{s.text}</b></span></button></li>)}</ul>
    </Room>
  );
}

/* ---------- Fix the labels ---------- */
export function LabelsGame({ p, onDone }: { p: LabelsP; onDone: Done }) {
  const c = useCheck();
  const [lab, setLab] = useState(p.items.map((x) => x.shown));
  function check() {
    c.tried();
    const bad = p.items.filter((x, i) => lab[i] !== x.truth).length;
    if (!bad) return c.setOk(true);
    c.setSay(`${plural(bad, "label")} still ${bad === 1 ? "is" : "are"} wrong. The robot would learn ${bad === 1 ? "that mistake" : "those mistakes"}.`);
  }
  return (
    <Room top title="Fix the labels" line={`These photos will teach a robot "${p.task}" Some labels are wrong. Tap a photo to swap its label, then train the robot.`}
      deck={c.ok ? (
        <Finish summary="Clean labels. The robot learned it right." situation={`Fixed training labels for "${p.task}"`} prompt="What would the robot get wrong if you'd left those labels?" good={c.tries <= 1 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Labels: ${p.items.map((x, i) => `${x.name}=${lab[i] ? p.yes : p.no}`).join(", ")}`} idle="Say each one out loud: is it really that?" onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check}>Train the robot</button></div>
        </>
      )}>
      <div className="ms-photos">{p.items.map((x, i) => <button key={x.name} className={lab[i] ? "yes" : "no"} onClick={() => { setLab(lab.map((v, j) => (j === i ? !v : v))); c.setSay(""); }} aria-label={`${x.name}, labelled ${lab[i] ? p.yes : p.no}`}><img src={pic(x.img)} alt="" /><small>{x.name}</small><b>{lab[i] ? p.yes : p.no}</b></button>)}</div>
    </Room>
  );
}

/* ---------- Train it fairly ---------- */
export function FairDataGame({ p, onDone }: { p: FairP; onDone: Done }) {
  const c = useCheck();
  const [on, setOn] = useState<number[]>([]);
  function check() {
    c.tried();
    const miss = fairMissing(p, on);
    if (miss.length) return c.setSay(`The door wouldn't recognise ${miss.join(" or ")}. They'd be locked out!`);
    c.setOk(true);
  }
  return (
    <Room top title="Train it fairly" line={`The monster school's door camera learns faces from ${p.k} photos. Most photos look alike. Pick ${p.k} so it learns every ${p.need.map((n) => ({ color: "colour", size: "size", horns: "kind of horns", spots: "kind of spots" })[n]).join(", ")}.`}
      deck={c.ok ? (
        <Finish summary="Fair training: every kind of monster can get in." situation="Chose fair training examples for a face camera." prompt="What happens to people an AI never saw while it was learning?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <Facts items={[["Picked", `${on.length} of ${p.k}`]]} />
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Picked ${on.length}; need ${p.need.join(", ")}.`} idle="Make a list: what do you still need?" onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check} disabled={on.length !== p.k}>Train the camera</button></div>
        </>
      )}>
      <div className="ms-monsters">{p.pool.map((m, i) => <button key={i} className={on.includes(i) ? "on" : ""} aria-pressed={on.includes(i)} aria-label={`Monster ${i + 1}`} disabled={!on.includes(i) && on.length >= p.k} onClick={() => { setOn(toggle(on, i)); c.setSay(""); }}><MonsterPic m={m} /></button>)}</div>
    </Room>
  );
}

/* ---------- Next word machine ---------- */
export function NextWordGame({ p, onDone }: { p: NextP; onDone: Done }) {
  const c = useCheck();
  const [on, setOn] = useState<number[]>([]);
  const [stage, setStage] = useState<"count" | "predict">("count");
  const tally = p.words.map((w) => on.filter((i) => p.sentences[i].word === w).length);
  const top = p.counts.indexOf(Math.max(...p.counts));
  function counted() {
    c.tried();
    const real = p.sentences.map((s, i) => (s.ctx === p.context ? i : -1)).filter((i) => i >= 0);
    if (on.some((i) => p.sentences[i].ctx !== p.context)) return c.setSay(`One of those doesn't say "${p.context}". Look closely at every word.`);
    if (real.some((i) => !on.includes(i))) return c.setSay(`You've missed a sentence that says "${p.context}".`);
    c.setSay(""); setStage("predict");
  }
  function guess(i: number) { if (i === top) return c.setOk(true); c.tried(); c.setSay(`The machine always picks the word it has seen most. Look at your tally.`); }
  return (
    <Room top title="Next word machine" line={stage === "count" ? `This little AI learned from these sentences. Tap the word that comes after "${p.context}" in each sentence. Only count exact matches.` : `Someone types "${p.context}…". Which word will the machine say next?`}
      deck={c.ok ? (
        <Finish summary={`It says "${p.words[top]}", because that came next most often (${p.counts[top]} times). That's how chat AIs pick words, with far more reading.`} situation="Counted words to predict like a language model." prompt="Why does an AI's guess depend on what it read before?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <div className="ms-tally">{p.words.map((w, i) => <span key={w}><b>{w}</b><i>{"|".repeat(tally[i]) || "–"}</i></span>)}</div>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Context "${p.context}"; tally ${tally.join(",")}.`} idle="Only sentences with exactly the same words count." onClue={c.clue} />}
          {stage === "count" ? <div className="ctl"><button className="go grow" onClick={counted} disabled={!on.length}>Done counting</button></div>
            : <div className="rl-chips">{p.words.map((w, i) => <button key={w} onClick={() => guess(i)}>{w}</button>)}</div>}
        </>
      )}>
      <ul className="ms-lib">{p.sentences.map((s, i) => <li key={i}>{s.pre} {s.ctx} <button className={on.includes(i) ? "on" : ""} aria-pressed={on.includes(i)} disabled={stage !== "count"} onClick={() => { setOn(toggle(on, i)); c.setSay(""); }}>{s.word}</button>.</li>)}</ul>
    </Room>
  );
}

/* ---------- Make it suggest ---------- */
function Tags({ tags }: { tags: string[] }) { return <span className="ms-tags">{tags.map((t) => <i key={t}><img src={pic(TAGS[t])} alt="" />{t}</i>)}</span>; }
export function SuggestGame({ p, onDone }: { p: SuggestP; onDone: Done }) {
  const c = useCheck();
  const [on, setOn] = useState<number[]>([]);
  const [result, setResult] = useState<number | null>(null);
  const seen: Record<string, number> = {};
  for (const i of on) for (const t of p.watch[i].tags) seen[t] = (seen[t] ?? 0) + 1;
  function watch() {
    c.tried();
    const s = suggestion(p, on);
    setResult(s.pick);
    if (s.pick === p.target) return;
    c.setSay(s.pick < 0 ? "It's a tie, so the app can't decide. Change one video." : `It suggests "${p.next[s.pick].title}" instead. Which topics pushed that one up?`);
  }
  return (
    <Room top title="Make it suggest" line={`A video app suggests the next video whose topics you've watched most. Pick ${plural(p.n, "video")} to watch so it suggests "${p.next[p.target].title}".`}
      deck={c.ok ? (
        <Finish summary={`It suggested "${p.next[p.target].title}". What you watch steers what you're shown.`} situation="Steered a recommendation app." prompt="How does what you watch change what an app shows you next?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <Facts items={[["Topics watched", Object.entries(seen).map(([k, v]) => `${k} ${v}`).join(", ") || "none"]]} />
          {result === p.target ? <SolLine text="The app suggests just the one you wanted." /> : c.say ? <SolLine text={c.say} /> : <Hint situation={`Watched ${on.map((i) => p.watch[i].title).join(", ")}.`} idle="Watching a video adds a point to each of its topics." onClue={c.clue} />}
          <div className="ctl">{result === p.target ? <button className="go grow" onClick={() => c.setOk(true)}>Done</button> : <button className="go grow" onClick={watch} disabled={on.length !== p.n}>Watch them</button>}</div>
        </>
      )}>
      <div className="ms-next"><b>The app will suggest one of these:</b>{p.next.map((v, i) => <span key={v.title} className={`${i === p.target ? "want" : ""} ${result === i ? "got" : ""}`}>{i === p.target && <em className="goal">Your goal</em>}{result === i && i !== p.target && <em className="now">It suggested this</em>}{v.title}<Tags tags={v.tags} /></span>)}</div>
      <b className="ms-listh">Pick {p.n} to watch:</b>
      <ul className="rl-tasks">{p.watch.map((v, i) => <li key={v.title}><button className={on.includes(i) ? "on" : ""} aria-pressed={on.includes(i)} disabled={!on.includes(i) && on.length >= p.n} onClick={() => { setOn(toggle(on, i)); setResult(null); c.setSay(""); }}><b className="n">{on.includes(i) ? "▶" : ""}</b><span><b>{v.title}</b><Tags tags={v.tags} /></span></button></li>)}</ul>
    </Room>
  );
}

/* ---------- Learn from data ---------- */
export function PredictGame({ p, onDone }: { p: PredictP; onDone: Done }) {
  const c = useCheck();
  const [v, setV] = useState(Math.round(p.maxN / 2));
  const tMin = 8, tMax = Math.max(30, p.ask + 2);
  const X = (t: number) => 30 + ((t - tMin) / (tMax - tMin)) * 270, Y = (n: number) => 190 - (n / p.maxN) * 170;
  function check() {
    c.tried();
    if (Math.abs(v - p.truth) <= p.tol) return c.setOk(true);
    c.setSay(v > p.truth ? "Too many. Look at the days just below and above." : "Too few. Look at the days just below and above.");
  }
  return (
    <Room top title="Learn from data" line={`The ice-cream van counted sales on different days. Slide the orange dot to predict sales on a ${p.ask} °C day.`}
      deck={c.ok ? (
        <Finish summary={`You said ${v}. The pattern says about ${p.truth}. AI predicts the same way: spot the pattern in past data.`} situation="Predicted from a scatter of data." prompt="How is this like the way an AI learns from examples?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          <div className="ms-slide"><button aria-label="Fewer" onClick={() => setV(Math.max(0, v - 1))}>−</button><input type="range" min={0} max={p.maxN} value={v} onChange={(e) => { setV(+e.target.value); c.setSay(""); }} aria-label={`Ice creams on a ${p.ask} degree day`} /><button aria-label="More" onClick={() => setV(Math.min(p.maxN, v + 1))}>+</button><b>{v}</b></div>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Points ${p.points.map((q) => `${q.t}:${q.n}${q.note ? "(rain)" : ""}`).join(" ")}; ask ${p.ask}; guess ${v}.`} idle="As it gets hotter, what happens to sales?" onClue={c.clue} />}
          <div className="ctl"><button className="go grow" onClick={check}>Predict</button></div>
        </>
      )}>
      <svg className="ms-plot" viewBox="0 0 310 220" aria-label="Sales against temperature">
        <line x1="30" y1="190" x2="300" y2="190" /><line x1="30" y1="20" x2="30" y2="190" />
        {[0, 0.5, 1].map((f) => <text key={f} x="26" y={Y(f * p.maxN) + 4} className="ax" textAnchor="end">{Math.round(f * p.maxN)}</text>)}
        {[10, 20, 30, ...(tMax > 34 ? [tMax - 2] : [])].map((t) => <text key={t} x={X(t)} y="205" className="ax" textAnchor="middle">{t}°</text>)}
        {p.points.map((q) => <g key={q.t}><circle cx={X(q.t)} cy={Y(q.n)} r="5" className={q.note ? "rain" : "pt"} />{q.note && <text x={X(q.t)} y={Y(q.n) - 9} className="ax" textAnchor="middle">rain</text>}</g>)}
        <line x1={X(p.ask)} y1="20" x2={X(p.ask)} y2="190" className="ask" />
        <circle cx={X(p.ask)} cy={Y(v)} r="8" className="guess" />
      </svg>
    </Room>
  );
}

/* ---------- Yes or no robot ---------- */
export function TreeGame({ p, onDone }: { p: TreeP; onDone: Done }) {
  const c = useCheck();
  const [used, setUsed] = useState<number[]>([]);
  const codes = p.animals.map((a) => answersOf(p, used, a.name));
  const clash = (i: number) => codes.filter((x) => x === codes[i]).length > 1;
  const allApart = p.animals.every((_, i) => !clash(i));
  function done() {
    c.tried();
    if (!allApart) return c.setSay("Some animals still have exactly the same answers.");
    if (used.length > p.best + (p.animals.length <= 4 ? 1 : 0)) return c.setSay(`All apart with ${plural(used.length, "question")}. It can be done with fewer. Which question isn't pulling its weight?`);
    c.setOk(true);
  }
  return (
    <Room top title="Yes or no robot" line="A robot guesses animals by asking yes-or-no questions. Pick questions until every animal has a different set of answers. Use as few as you can."
      deck={c.ok ? (
        <Finish summary={`Every animal told apart with ${plural(used.length, "question")}.`} situation="Chose yes/no questions to tell animals apart." prompt="What makes a yes-or-no question a good one?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Questions ${used.map((q) => p.questions[q].q).join(" ")}; codes ${codes.join(",")}.`} idle="A good question splits the group roughly in half." onClue={c.clue} />}
          <div className="ctl two"><button className="go ghost" onClick={() => { setUsed([]); c.setSay(""); }} disabled={!used.length}>Start again</button><button className="go grow" onClick={done} disabled={!used.length}>All told apart</button></div>
        </>
      )}>
      <div className="rl-chips">{p.questions.map((q, i) => <button key={q.q} className={used.includes(i) ? "on" : ""} aria-pressed={used.includes(i)} onClick={() => { setUsed(toggle(used, i)); c.setSay(""); }}>{q.q}</button>)}</div>
      <div className="ms-animals">{p.animals.map((a, i) => <div key={a.name} className={clash(i) ? "clash" : "apart"}><img src={pic(a.img)} alt="" /><b>{a.name}</b><span>{used.map((q) => (p.questions[q].yes.includes(a.name) ? "Yes" : "No")).join(" · ") || "–"}</span></div>)}</div>
    </Room>
  );
}

/* ---------- Chatbot red flags ---------- */
export function RedFlagsGame({ p, onDone }: { p: RedP; onDone: Done }) {
  const c = useCheck();
  const [at, setAt] = useState(0);
  const [on, setOn] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const [right, setRight] = useState(0);
  const chat = p.chats[at];
  function check() {
    c.tried();
    const flags = chat.map((l, i) => (l.flag ? i : -1)).filter((i) => i >= 0);
    const ok = flags.every((i) => on.includes(i)) && on.every((i) => chat[i].flag);
    if (ok) setRight((n) => n + 1);
    setShown(true);
    c.setSay(ok ? "You caught every red flag." : "Not quite. The red ones are the red flags; read why.");
  }
  function next() { if (at + 1 < p.chats.length) { setAt(at + 1); setOn([]); setShown(false); c.setSay(""); } else c.setOk(true); }
  return (
    <Room top title="Chatbot red flags" line="Read the chat. Tap every chatbot message that's a red flag: asking for personal things, secrets, pretending to be human, pressure, or being sure when it's wrong."
      deck={c.ok ? (
        <Finish summary={`${right} of ${p.chats.length} chats spotted perfectly.`} situation="Spotted red flags in chatbot conversations." prompt="What would you do if a chatbot said one of those things?" good={right === p.chats.length && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Chat: ${chat.map((l) => `${l.who}: ${l.text}`).join(" / ")}`} idle="Would a kind, honest helper say this?" onClue={c.clue} />}
          <div className="ctl">{shown ? <button className="go grow" onClick={next}>{at + 1 < p.chats.length ? "Next chat" : "Done"}</button> : <button className="go grow" onClick={check}>Check</button>}</div>
        </>
      )}>
      <div className="ms-chat">
        {chat.map((l, i) => l.who === "me" ? <div key={i} className="me">{l.text}</div> : (
          <button key={i} className={`bot ${on.includes(i) ? "on" : ""} ${shown ? (l.flag ? "flag" : "fine") : ""}`} aria-pressed={on.includes(i)} disabled={shown} onClick={() => { setOn(toggle(on, i)); c.setSay(""); }}>{l.text}{shown && <small>{l.why}</small>}</button>
        ))}
      </div>
    </Room>
  );
}

/* ---------- Check the summary ---------- */
export function SummaryGame({ p, onDone }: { p: SummaryP; onDone: Done }) {
  const c = useCheck();
  const [stage, setStage] = useState<"wrong" | "missing">("wrong");
  function wrong(i: number) {
    c.tried();
    if (i !== p.wrong) return c.setSay("That line matches the article. Check the others word by word.");
    c.setSay("");
    if (p.missing === null) c.setOk(true); else setStage("missing");
  }
  function missing(i: number) {
    c.tried();
    if (i === p.missing) return c.setOk(true);
    c.setSay(p.summary.some((s) => s.split(" ")[1] === p.article[i].split(" ")[1]) ? "The summary already covers that one." : "That's left out, but is it the most important part? Which bit tells you what to do?");
  }
  return (
    <Room top title="Check the summary" line={stage === "wrong" ? "An AI shortened this article. Tap the summary line that gets something wrong." : "Something important is missing from the summary. Tap the sentence in the article it should have kept."}
      deck={c.ok ? (
        <Finish summary={p.why} situation={`Checked an AI summary of "${p.title}".`} prompt="Why read the original when something really matters?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {c.say ? <SolLine text={c.say} /> : <Hint situation={`Article: ${p.article.join(" ")} Summary: ${p.summary.join(" ")}`} idle="Numbers and 'not' are easy to get wrong." onClue={c.clue} />}
        </>
      )}>
      <article className="rl-post ms-article"><header><img src={pic("books")} alt="" />{p.title}</header>
        {p.article.map((s, i) => <button key={s} disabled={stage !== "missing"} onClick={() => missing(i)}>{s}</button>)}
      </article>
      <article className="rl-post"><header><img src={pic("robot")} alt="" />AI summary</header>
        {p.summary.map((s, i) => <button key={s} disabled={stage !== "wrong"} className={stage === "missing" && i === p.wrong ? "on" : ""} onClick={() => wrong(i)}>{s}</button>)}
      </article>
    </Room>
  );
}

/* ---------- Right tool for the job ---------- */
export function ToolGame({ p, onDone }: { p: ToolP; onDone: Done }) {
  const c = useCheck();
  const [pick, setPick] = useState<(number | null)[]>(p.jobs.map(() => null));
  const [shown, setShown] = useState(false);
  const right = p.jobs.filter((j, i) => pick[i] !== null && j.ok.includes(pick[i]!)).length;
  function check() {
    c.tried();
    if (pick.some((x) => x === null)) return c.setSay("Choose a tool for every job.");
    setShown(true);
  }
  return (
    <Room top title="Right tool for the job" line="For each job, choose the best tool. AI is great at some jobs and the wrong choice for others."
      deck={c.ok ? (
        <Finish summary={`${right} of ${p.jobs.length} jobs matched.`} situation="Chose between calculator, search, AI and a grown-up." prompt="When is AI the wrong tool?" good={right >= p.jobs.length - 1 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {shown ? <SolLine text={`${right} of ${p.jobs.length} right. Read why under each job.`} /> : c.say ? <SolLine text={c.say} /> : <Hint situation={`Jobs: ${p.jobs.map((j) => j.text).join("; ")}`} idle="Exact sums? Something that changes daily? Safety or feelings?" onClue={c.clue} />}
          <div className="ctl">{shown ? <button className="go grow" onClick={() => c.setOk(true)}>Done</button> : <button className="go grow" onClick={check}>Check</button>}</div>
        </>
      )}>
      <ul className="ms-jobs">{p.jobs.map((j, i) => (
        <li key={j.text} className={shown ? (j.ok.includes(pick[i]!) ? "ok" : "bad") : ""}><b>{j.text}</b>
          <div className="seg" role="group" aria-label={`Tool for: ${j.text}`}>{p.tools.map((t, k) => <button key={t} className={pick[i] === k ? "on" : ""} aria-pressed={pick[i] === k} disabled={shown} onClick={() => { setPick(pick.map((x, m) => (m === i ? k : x))); c.setSay(""); }}>{t}</button>)}</div>
          {shown && <small>{j.why}</small>}
        </li>
      ))}</ul>
    </Room>
  );
}

/* ---------- How a computer sees ---------- */
export function PixelsGame({ p, onDone }: { p: PixelsP; onDone: Done }) {
  const c = useCheck();
  const [g, setG] = useState<number[]>(p.grid.map(() => 0));
  const [done, setDone] = useState(false);
  const rows = Array.from({ length: p.size }, (_, r) => p.grid.slice(r * p.size, (r + 1) * p.size));
  const NAME = ["white", p.shades === 3 ? "light" : "dark", "dark"];
  function check() {
    c.tried();
    const bad = g.filter((v, i) => v !== p.grid[i]).length;
    if (!bad) return setDone(true);
    c.setSay(`${plural(bad, "square")} ${bad === 1 ? "doesn't" : "don't"} match the numbers yet.`);
  }
  return (
    <Room top title="How a computer sees" line={`To a computer, a picture is just numbers. ${p.shades === 3 ? "0 is white, 1 is light, 2 is dark" : "0 is white, 1 is dark"}.${p.runs ? " Each row is written short: a 2 on a white tile means two white squares, a 3 on a dark tile means three dark ones." : ""} Tap squares to colour them and see what it is.`}
      deck={c.ok ? (
        <Finish summary={`It's ${p.name}! Every photo is made of numbers like these, millions of them.`} situation="Turned numbers into a picture like a computer." prompt="What does a computer really 'see' when it looks at a photo?" good={c.tries <= 2 && c.clues < 2} clues={c.clues} onDone={onDone} />
      ) : (
        <>
          {done ? <SolLine text={`It's ${p.name}!`} /> : c.say ? <SolLine text={c.say} /> : <Hint situation={`Pixel grid ${p.size}x${p.size}.`} idle="Go one row at a time." onClue={c.clue} />}
          <div className="ctl">{done ? <button className="go grow" onClick={() => c.setOk(true)}>Done</button> : <button className="go grow" onClick={check}>Show the picture</button>}</div>
        </>
      )}>
      <div className="ms-pixels">
        {rows.map((row, r) => (
          <div key={r} className="ms-prow">
            <span className="code">{p.runs ? runsOf(row).map(([v, n], k) => <i key={k} className={`run s${v}${p.shades === 2 && v ? " dark" : ""}`} aria-label={`${n} ${NAME[v]}`}>{n}</i>) : row.join(" ")}</span>
            <span className="cells">{row.map((_, k) => { const i = r * p.size + k; return <button key={k} className={`s${g[i]}${p.shades === 2 && g[i] ? " dark" : ""}`} disabled={done} aria-label={`Row ${r + 1} square ${k + 1}: ${NAME[g[i]]}`} onClick={() => { setG(g.map((v, j) => (j === i ? (v + 1) % p.shades : v))); c.setSay(""); }} />; })}</span>
          </div>
        ))}
      </div>
    </Room>
  );
}

/* ---------- Learn, don't copy ---------- */
export function LearnGame({ p, onDone }: { p: LearnP; onDone: Done }) {
  return <SortGame p={p} onDone={onDone} title="Learn, don't copy" line="Does this way of using AI help you learn, or does it do the work for you?"
    items={LEARN_THINGS.map((t) => ({ text: t.text, yes: t.ok, why: t.why }))} yes="Helps me learn" no="Does it for me" prompt="What's one way you could use AI to learn something this week?" situation="Sorted ways of using AI for schoolwork." />;
}
