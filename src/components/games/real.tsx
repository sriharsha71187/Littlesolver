"use client";
/* eslint-disable @next/next/no-img-element */
// Real-world rooms: money, data, fair or not, build and fix, real or fake, plus Fermi estimates,
// planning and asking AI well. Answers are built, tested or argued, then checked against the key.
import { useMemo, useState } from "react";
import {
  bridgeCost, flight, money, strength,
  type BagsP, type BestBuyP, type BreakP, type BridgeP, type ChangeP, type ChartP, type ChoresP, type FermiP, type FlagsP, type ForwardP,
  type JarsP, type MorningP, type PackP, type PlaneP, type PromptP, type SourceP, type SpinnerP, type TallyP, type TorchP, type TrickP,
} from "@/lib/real";
import { hm } from "@/lib/problems";
import { SolLine } from "../parts";
import { Finish, Hint, Marks, pic, Room, type Done } from "./kit";
import { Facts, Meter, Stepper, Steps, useClues } from "./solve";

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 1 });
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/* ===================== Money and choices ===================== */

export function BestBuyGame({ p, onDone }: { p: BestBuyP; onDone: Done }) {
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [shown, setShown] = useState<number | null>(null);
  const [clues, clue] = useClues();
  const R = p.rounds[at];
  const done = marks.length === p.rounds.length && shown === null;
  const per = (i: number) => money(Math.round(R.deals[i].price / R.deals[i].count));
  function choose(i: number) { if (shown !== null) return; setShown(i); setMarks([...marks, i === R.best]); }
  function next() { setShown(null); if (at < p.rounds.length - 1) setAt(at + 1); }
  const right = marks.filter(Boolean).length;
  return (
    <Room title="Best buy" line={`Which pack of ${p.things} is better value? Tap it.`}
      deck={done ? (
        <Finish summary={`${right} of ${p.rounds.length} best buys found. The trick is the price of one.`} situation={`Compared packs of ${p.things}.`} prompt="How did you work out which was the better buy?" good={right >= p.rounds.length - 1} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Marks marks={marks} total={p.rounds.length} />
          {shown !== null ? <SolLine text={`${shown === R.best ? "Yes." : "Not quite."} ${R.deals.map((d, i) => `${d.count} for ${money(d.price)} is ${per(i)} each`).join(", ")}.`} />
            : <Hint situation={`Packs: ${R.deals.map((d) => `${d.count} for ${money(d.price)}`).join("; ")}.`} idle="What does one cost in each pack?" onClue={clue} />}
          {shown !== null && <div className="ctl"><button className="go grow" onClick={next}>{at < p.rounds.length - 1 ? "Next shelf" : "Finish"}</button></div>}
        </>
      )}>
      <div className="rl-deals">
        {R.deals.map((d, i) => (
          <button key={i} className={`rl-deal ${shown !== null && i === R.best ? "best" : ""} ${shown === i && i !== R.best ? "miss" : ""}`} onClick={() => choose(i)} aria-label={`${d.count} ${p.things} for ${money(d.price)}`}>
            <span className="rl-pack">{Array.from({ length: Math.min(d.count, 12) }, (_, k) => <img key={k} src={pic(p.img)} alt="" />)}</span>
            <b>{d.count} {d.count === 1 ? p.thing : p.things}</b><em>{money(d.price)}</em>
            {shown !== null && <small>{per(i)} each</small>}
          </button>
        ))}
      </div>
    </Room>
  );
}

export function ChangeGame({ p, onDone }: { p: ChangeP; onDone: Done }) {
  const [at, setAt] = useState(0);
  const [given, setGiven] = useState<number[]>([]);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [say, setSay] = useState("");
  const [tries, setTries] = useState(0);
  const [clues, clue] = useClues();
  const R = p.rounds[at];
  const total = R.items.reduce((s, x) => s + x.price, 0);
  const owe = R.paid - total;
  const sum = given.reduce((s, x) => s + x, 0);
  const done = marks.length === p.rounds.length;
  function give() {
    setTries((t) => t + 1);
    if (sum < owe) return setSay(`That's ${money(sum)}. They should get more back.`);
    if (sum > owe) return setSay(`That's ${money(sum)}, too much. You'd lose money.`);
    setMarks([...marks, true]); setSay(""); setGiven([]);
    if (at < p.rounds.length - 1) setAt(at + 1);
  }
  return (
    <Room title="Change please" line={done ? "Every customer got the right change." : `${R.items.map((x) => `${x.name} ${money(x.price)}`).join(" + ")}. They pay with ${money(R.paid)}. Give the change.`}
      deck={done ? (
        <Finish summary="All the change was right." situation="Gave change at a stall." prompt="How did you work out the change?" good={tries <= p.rounds.length + 2 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Marks marks={marks} total={p.rounds.length} label={(i) => `Customer ${i + 1}`} />
          <div className="rl-coins">{p.coins.map((c) => <button key={c} onClick={() => { setGiven((g) => [...g, c]); setSay(""); }} className={c >= 500 ? "note" : ""}>{money(c)}</button>)}</div>
          {say ? <SolLine text={say} /> : <Hint situation={`Cost ${money(total)}, paid ${money(R.paid)}, given ${money(sum)} so far.`} idle="Count up from the price to what they paid." onClue={clue} />}
          <div className="ctl two"><button className="go ghost" onClick={() => setGiven(given.slice(0, -1))} disabled={!given.length}>Undo</button><button className="go grow" onClick={give} disabled={!given.length}>Hand over {money(sum)}</button></div>
        </>
      )}>
      <div className="rl-till">
        <div className="rl-receipt">{R.items.map((x) => <div key={x.name}><span>{x.name}</span><b>{money(x.price)}</b></div>)}<div className="tot"><span>Paid</span><b>{money(R.paid)}</b></div></div>
        <div className="rl-hand" aria-label={`Change given: ${money(sum)}`}>{given.length ? given.map((c, i) => <span key={i} className={c >= 500 ? "note" : ""}>{money(c)}</span>) : <em>Tap coins to give change</em>}</div>
      </div>
    </Room>
  );
}

export function JarsGame({ p, onDone }: { p: JarsP; onDone: Done }) {
  const [v, setV] = useState({ spend: p.weekly, save: 0, share: 0 });
  const [say, setSay] = useState("");
  const [tries, setTries] = useState(0);
  const [ok, setOk] = useState(false);
  const [clues, clue] = useClues();
  const total = v.spend + v.save + v.share;
  const set = (k: keyof typeof v) => (n: number) => { setV({ ...v, [k]: n }); setSay(""); };
  function check() {
    setTries((t) => t + 1);
    if (total !== p.weekly) return setSay(`The jars hold $${total}, but you get $${p.weekly} a week.`);
    if (v.save * p.weeks < p.goal) return setSay(`$${v.save} a week for ${p.weeks} weeks is $${v.save * p.weeks}. ${p.item[0].toUpperCase() + p.item.slice(1)} costs $${p.goal}.`);
    if (v.share < p.shareMin) return setSay(`You promised at least $${p.shareMin} a week to share.`);
    if (v.spend < p.spendMin) return setSay(`You need $${p.spendMin} a week to spend on ${p.spendFor}.`);
    setOk(true);
  }
  return (
    <Room top title="Spend, save, share" line={`You get $${p.weekly} a week. Save for ${p.item} ($${p.goal}) in ${p.weeks} weeks, share at least $${p.shareMin} a week${p.spendMin ? `, and keep $${p.spendMin} for ${p.spendFor}` : ""}.`}
      deck={ok ? (
        <Finish summary={`Each week: $${v.spend} spend, $${v.save} save, $${v.share} share. ${p.item[0].toUpperCase() + p.item.slice(1)} in ${Math.ceil(p.goal / v.save)} weeks.`} situation={`Split $${p.weekly} pocket money into three jars.`} prompt="Which jar was hardest to decide, and why?" good={tries <= 3 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Meter label="In the jars" have={total} need={p.weekly} money />
          {say ? <SolLine text={say} /> : <Hint situation={`Spend $${v.spend}, save $${v.save}, share $${v.share} of $${p.weekly}.`} idle="Start with the goal: how much must you save each week?" onClue={clue} />}
          <div className="ctl"><button className="go grow" onClick={check}>Try this plan</button></div>
        </>
      )}>
      <div className="rl-jars">
        {(["spend", "save", "share"] as const).map((k) => (
          <div key={k} className={`rl-jar ${k}`}>
            <div className="glassjar" style={{ ["--fill" as string]: `${Math.min(100, (v[k] / p.weekly) * 100)}%` }}><b>${v[k]}</b></div>
            <span>{k[0].toUpperCase() + k.slice(1)}</span>
            <Stepper value={v[k]} set={set(k)} max={p.weekly} label={k} />
          </div>
        ))}
      </div>
    </Room>
  );
}

/* ===================== Estimate it ===================== */

export function FermiGame({ p, onDone }: { p: FermiP; onDone: Done }) {
  const [guess, setGuess] = useState<number | null>(null);
  const [vals, setVals] = useState<number[]>(() => p.factors.map((f) => (f.given ? f.value : Math.round((f.lo + f.hi) / 2 / f.step) * f.step)));
  const [worked, setWorked] = useState<number | null>(null);
  const [clues, clue] = useClues();
  const product = vals.reduce((a, v, i) => (p.factors[i].op === "×" ? a * v : a / v), 1);
  const mag = (n: number) => Math.floor(Math.log10(Math.max(1, n)));
  const close = guess !== null && Math.abs(mag(guess) - mag(p.answer)) <= 1;
  const sane = worked !== null && worked / p.answer < 3 && p.answer / worked < 3;
  const step = guess === null ? 0 : worked === null ? 1 : 2;
  return (
    <Room top title={p.question} line={step === 0 ? "Guess first: about how big is the answer? Pick one." : step === 1 ? "Now work it out. Pick a sensible number for each unknown." : `About ${fmt(p.answer)} ${p.unit}.`}
      deck={step === 2 ? (
        <Finish summary={`Your guess: about ${fmt(guess!)}. Worked out: about ${fmt(Math.round(worked!))}. The real answer is about ${fmt(Math.round(p.answer))} ${p.unit}. ${close ? "Your guess was the right size!" : "Breaking it into pieces got you much closer."}`}
          situation={`Fermi estimate: ${p.question}`} prompt="Which piece was hardest to guess, and how did you pick a number?" good={sane && clues < 2} clues={clues} onDone={onDone} />
      ) : step === 0 ? (
        <>
          <div className="rl-scale">{p.scale.map((s) => <button key={s} className="go ghost" onClick={() => setGuess(s)}>{fmt(s)}</button>)}</div>
          <Hint situation={`Guessing the size of: ${p.question}`} idle="Just a hunch. Tens? Thousands? Millions?" onClue={clue} />
        </>
      ) : (
        <>
          <Steps at={1} total={2} />
          <SolLine quiet text={`Worked out so far: about ${fmt(Math.round(product))} ${p.unit}`} />
          <Hint situation={`Fermi: ${p.question}; values ${vals.join(", ")}.`} idle="It doesn't have to be exact. A sensible number is enough." onClue={clue} />
          <div className="ctl"><button className="go grow" onClick={() => setWorked(product)}>That&apos;s my estimate</button></div>
        </>
      )}>
      <div className="rl-fermi">
        <img src={pic(p.img)} alt="" />
        {step > 0 && (
          <ol>
            {p.factors.map((f, i) => (
              <li key={f.label}>
                <span className="op">{i === 0 ? "" : f.op}</span>
                <span className="lab">{f.label}</span>
                {f.given ? <b>{fmt(f.value)}</b> : step === 1 ? <Stepper value={vals[i]} set={(n) => setVals(vals.map((x, j) => (j === i ? n : x)))} min={f.lo} max={f.hi} step={f.step} label={f.label} /> : <b>{fmt(vals[i])} <small>(really about {fmt(f.value)})</small></b>}
              </li>
            ))}
          </ol>
        )}
        {guess !== null && <p className="rl-guess">Your guess: about <b>{fmt(guess)}</b></p>}
      </div>
    </Room>
  );
}

/* ===================== Data detective ===================== */

function Bars({ cats, step, top, axisFrom = 0, onTap, hot }: { cats: { name: string; img?: string; n: number }[]; step: number; top: number; axisFrom?: number; onTap?: (i: number) => void; hot?: number }) {
  const lines = [];
  for (let v = axisFrom; v <= top; v += step) lines.push(v);
  const h = (n: number) => `${Math.max(0, ((n - axisFrom) / (top - axisFrom)) * 100)}%`;
  return (
    <div className="rl-chart">
      <div className="rl-axis">{[...lines].reverse().map((v) => <span key={v} style={{ bottom: h(v) }}>{v}</span>)}</div>
      <div className="rl-plot">
        {lines.map((v) => <i key={v} className="grid" style={{ bottom: h(v) }} />)}
        {cats.map((c, i) => (
          <button key={c.name} className={`bar ${hot === i ? "hot" : ""}`} disabled={!onTap} onClick={() => onTap?.(i)} aria-label={`${c.name}`}>
            <i style={{ height: h(c.n) }} />
          </button>
        ))}
      </div>
      <div className="rl-labels">{cats.map((c) => <span key={c.name}>{c.img && <img src={pic(c.img)} alt="" />}{c.name}</span>)}</div>
    </div>
  );
}

export function ChartGame({ p, onDone }: { p: ChartP; onDone: Done }) {
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [val, setVal] = useState(0);
  const [say, setSay] = useState("");
  const [tapped, setTapped] = useState<number | undefined>();
  const [clues, clue] = useClues();
  const Q = p.qs[at];
  const done = marks.length === p.qs.length;
  const top = Math.ceil(Math.max(...p.cats.map((c) => c.n)) / p.step) * p.step;
  function answer(x: number) {
    const ok = x === Q.answer;
    setMarks([...marks, ok]);
    setSay(ok ? "Right." : Q.kind === "most" || Q.kind === "least" ? `It was ${p.cats[Q.answer].name}.` : `It was ${Q.answer}.`);
    setTimeout(() => { setSay(""); setVal(0); setTapped(undefined); if (at < p.qs.length - 1) setAt(at + 1); }, 1400);
  }
  const tapQ = Q.kind === "most" || Q.kind === "least";
  return (
    <Room title={p.title} line={done ? "Chart read." : Q.text}
      deck={done ? (
        <Finish summary={`${marks.filter(Boolean).length} of ${p.qs.length} right.`} situation={`Read a bar chart about ${p.title.toLowerCase()}.`} prompt="How did you read the numbers off the chart?" good={marks.filter(Boolean).length >= p.qs.length - 1 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Marks marks={marks} total={p.qs.length} label={(i) => `Question ${i + 1}`} />
          {say ? <SolLine text={say} /> : <Hint situation={`Chart: ${p.cats.map((c) => c.name).join(", ")}; question: ${Q.text}`} idle={`Each line on the side goes up by ${p.step}.`} onClue={clue} />}
          {!tapQ && <div className="ctl"><Stepper value={val} set={setVal} max={999} label="answer" /><button className="go grow" disabled={!!say} onClick={() => answer(val)}>Check</button></div>}
        </>
      )}>
      <Bars cats={p.cats} step={p.step} top={top} hot={tapped} onTap={tapQ && !say && !done ? (i) => { setTapped(i); answer(i); } : undefined} />
    </Room>
  );
}

export function TallyGame({ p, onDone }: { p: TallyP; onDone: Done }) {
  const [n, setN] = useState<number[]>(p.cats.map(() => 0));
  const [say, setSay] = useState("");
  const [tries, setTries] = useState(0);
  const [ok, setOk] = useState(false);
  const [clues, clue] = useClues();
  const top = Math.max(...p.cats.map((c) => c.n), 4) + p.each * 2;
  function check() {
    setTries((t) => t + 1);
    const wrong = p.cats.findIndex((c, i) => c.n !== n[i]);
    if (wrong < 0) return setOk(true);
    setSay(`Count the ${p.cats[wrong].name.toLowerCase()} votes again. ${n[wrong] < p.cats[wrong].n ? "There are more." : "There are fewer."}`);
  }
  return (
    <Room top title={`Make the chart: ${p.title}`} line={`Here are everyone's votes${p.each > 1 ? ". Each picture is 2 votes" : ""}. Build the bars to match.`}
      deck={ok ? (
        <Finish summary="Your chart matches every vote." situation={`Built a bar chart from ${p.votes.length} pictures.`} prompt="How did you make sure your count was right?" good={tries <= 2 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="rl-tally-ctl">{p.cats.map((c, i) => <div key={c.name}><span>{c.name}</span><Stepper value={n[i]} set={(v) => { setN(n.map((x, j) => (j === i ? v : x))); setSay(""); }} step={p.each} max={40} label={c.name} /></div>)}</div>
          {say ? <SolLine text={say} /> : <Hint situation={`Counting votes: ${p.cats.map((c) => c.name).join(", ")}.`} idle="Count one kind at a time." onClue={clue} />}
          <div className="ctl"><button className="go grow" onClick={check}>Check my chart</button></div>
        </>
      )}>
      <div className="rl-votes" aria-label="Votes">{p.votes.map((v, i) => <img key={i} src={pic(p.cats[v].img)} alt={p.cats[v].name} />)}</div>
      <Bars cats={p.cats.map((c, i) => ({ ...c, n: n[i] }))} step={p.each * (top > 12 ? 2 : 1)} top={top} />
    </Room>
  );
}

export function TrickGame({ p, onDone }: { p: TrickP; onDone: Done }) {
  const [at, setAt] = useState(0);
  const [fair, setFair] = useState<boolean | null>(null);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [said, setSaid] = useState("");
  const [clues, clue] = useClues();
  const R = p.rounds[at];
  const done = marks.length === p.rounds.length && !said;
  const top = Math.max(...R.bars.map((b) => b.n));
  function reason(i: number) {
    const ok = (fair === R.fair) && i === R.reason;
    setMarks([...marks, ok]); setSaid(`${ok ? "Spot on." : "Look again."} ${R.truth}`);
  }
  function next() { setSaid(""); setFair(null); if (at < p.rounds.length - 1) setAt(at + 1); }
  return (
    <Room title="Is the graph fair?" line={done ? "Every chart checked." : R.claim}
      deck={done ? (
        <Finish summary={`${marks.filter(Boolean).length} of ${p.rounds.length} charts called right.`} situation="Checked charts for tricks." prompt="What's one trick a chart can use to fool you?" good={marks.filter(Boolean).length >= p.rounds.length - 1 && clues < 2} clues={clues} onDone={onDone} />
      ) : said ? (
        <><SolLine text={said} /><div className="ctl"><button className="go grow" onClick={next}>Next chart</button></div></>
      ) : fair === null ? (
        <>
          <Marks marks={marks} total={p.rounds.length} label={(i) => `Chart ${i + 1}`} />
          <Hint situation={`Claim: ${R.claim}; axis from ${R.axisFrom}; ${R.asked ? `${R.asked} asked` : ""}`} idle="Look at the numbers on the side, and how many people were asked." onClue={clue} />
          <div className="ctl two"><button className="go ghost grow" onClick={() => setFair(true)}>Fair</button><button className="go ghost grow" onClick={() => setFair(false)}>Misleading</button></div>
        </>
      ) : (
        <>
          <SolLine quiet text={fair ? "Why is it fair?" : "What's the trick?"} />
          <div className="rl-reasons">{R.reasons.map((x, i) => <button key={x} className="go ghost" onClick={() => reason(i)}>{x}</button>)}</div>
        </>
      )}>
      <div className="rl-trick">
        <Bars cats={R.bars} step={Math.max(1, Math.ceil((top - R.axisFrom) / 5))} top={top + (R.axisFrom ? 1 : 0)} axisFrom={R.axisFrom} />
        {R.asked && <p className="rl-note">Asked: {R.asked} people</p>}
      </div>
    </Room>
  );
}

/* ===================== Fair or not? ===================== */

function Pie({ sizes, colors, onTap, spin }: { sizes: number[]; colors: (string | null)[]; onTap?: (i: number) => void; spin?: number }) {
  const total = sizes.reduce((a, b) => a + b, 0);
  const starts = sizes.map((_, i) => -Math.PI / 2 + (sizes.slice(0, i).reduce((a, b) => a + b, 0) / total) * Math.PI * 2);
  return (
    <svg viewBox="-110 -110 220 220" className="rl-pie" role="group" aria-label="Spinner">
      {sizes.map((s, i) => {
        const a0 = starts[i], a1 = a0 + (s / total) * Math.PI * 2;
        const large = a1 - a0 > Math.PI ? 1 : 0;
        const d = `M0 0 L${100 * Math.cos(a0)} ${100 * Math.sin(a0)} A100 100 0 ${large} 1 ${100 * Math.cos(a1)} ${100 * Math.sin(a1)} Z`;
        return <path key={i} d={d} fill={colors[i] ?? "var(--paper-3)"} stroke="var(--card)" strokeWidth="3" onClick={() => onTap?.(i)} style={{ cursor: onTap ? "pointer" : undefined }} role={onTap ? "button" : undefined} aria-label={`Section ${i + 1}`} />;
      })}
      <g style={{ transform: `rotate(${spin ?? 0}deg)`, transition: "transform 900ms cubic-bezier(.2,.8,.2,1)" }}><path d="M0 -84 L8 0 L-8 0 Z" fill="var(--ink)" /></g>
      <circle r="10" fill="var(--ink)" />
    </svg>
  );
}

export function SpinnerGame({ p, onDone }: { p: SpinnerP; onDone: Done }) {
  const [own, setOwn] = useState<(number | null)[]>(p.sizes.map(() => null));
  const [say, setSay] = useState("");
  const [tries, setTries] = useState(0);
  const [ok, setOk] = useState(false);
  const [test, setTest] = useState<number[] | null>(null);
  const [clues, clue] = useClues();
  const total = p.sizes.reduce((a, b) => a + b, 0);
  const share = p.players.map((_, k) => own.reduce<number>((s, o, i) => s + (o === k ? p.sizes[i] : 0), 0));
  const tap = (i: number) => { setOwn((own) => own.map((o, j) => (j === i ? (o === null ? 0 : o + 1 >= p.players.length ? null : o + 1) : o))); setSay(""); setTest(null); };
  function check() {
    setTries((t) => t + 1);
    if (own.some((o) => o === null)) return setSay("Colour every section first.");
    if (share.every((s) => s * p.players.length === total)) { setOk(true); return; }
    const big = share.indexOf(Math.max(...share));
    setSay(`${p.players[big].name} has more of the circle than the others. Test it to see.`);
  }
  function spinTest() {
    const r = p.players.map(() => 0);
    for (let k = 0; k < 30; k++) { let x = Math.random() * total; for (let i = 0; i < p.sizes.length; i++) { x -= p.sizes[i]; if (x < 0) { const o = own[i]; if (o !== null) r[o]++; break; } } }
    setTest(r);
  }
  const unequal = new Set(p.sizes).size > 1;
  return (
    <Room title="Make it fair" line={`Tap the sections to colour them. Give ${p.players.map((x) => x.name).join(", ")} the same chance to win.${unequal ? " Careful: the sections aren't all the same size." : ""}`}
      deck={ok ? (
        <Finish summary={`Fair: each colour has ${share[0]} of the ${total} parts of the circle.`} situation="Coloured a spinner so it's fair." prompt="How do you know your spinner is fair now?" good={tries <= 2 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          {test ? <SolLine text={`30 test spins: ${p.players.map((x, k) => `${x.name} ${test[k]}`).join(", ")}.`} /> : say ? <SolLine text={say} /> : <Hint situation={`Spinner parts ${p.sizes.join(",")}; shares ${share.join(",")}.`} idle="Tap a section to change its colour." onClue={clue} />}
          <div className="ctl two"><button className="go ghost" onClick={spinTest} disabled={own.some((o) => o === null)}>Test: spin 30 times</button><button className="go grow" onClick={check}>It&apos;s fair</button></div>
        </>
      )}>
      <div className="rl-spinbox">
        <Pie sizes={p.sizes} colors={own.map((o) => (o === null ? null : p.players[o].color))} onTap={ok ? undefined : tap} />
        <div className="rl-legend">{p.players.map((x, k) => <span key={x.name}><i style={{ background: x.color }} />{x.name}: {share[k]} of {total}</span>)}</div>
      </div>
    </Room>
  );
}

export function BagsGame({ p, onDone }: { p: BagsP; onDone: Done }) {
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [pickd, setPick] = useState<number | null>(null);
  const [draws, setDraws] = useState<number[] | null>(null);
  const [clues, clue] = useClues();
  const R = p.rounds[at];
  const done = marks.length === p.rounds.length && pickd === null;
  function draw() { setDraws(R.bags.map((b) => { let k = 0; for (let i = 0; i < 20; i++) if (Math.random() * (b.red + b.blue) < b.red) k++; return k; })); }
  function choose(i: number) { if (pickd !== null) return; setPick(i); setMarks([...marks, i === R.best]); }
  function next() { setPick(null); setDraws(null); if (at < p.rounds.length - 1) setAt(at + 1); }
  return (
    <Room title="Pick a bag" line="You win if you pull out a red marble without looking. Which bag gives you the best chance?"
      deck={done ? (
        <Finish summary={`${marks.filter(Boolean).length} of ${p.rounds.length} best bags picked.`} situation="Compared chances of drawing red." prompt="How did you decide which bag was best?" good={marks.filter(Boolean).length >= p.rounds.length - 1 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Marks marks={marks} total={p.rounds.length} />
          {pickd !== null ? <SolLine text={`${pickd === R.best ? "Best choice." : "Not the best."} ${R.bags.map((b, i) => `Bag ${String.fromCharCode(65 + i)}: ${b.red} red out of ${b.red + b.blue}`).join(". ")}.`} />
            : draws ? <SolLine text={`20 test draws each: ${draws.map((d, i) => `Bag ${String.fromCharCode(65 + i)} got ${d} red`).join(", ")}. Tests are a clue, not proof.`} />
            : <Hint situation={`Bags: ${R.bags.map((b) => `${b.red} red ${b.blue} blue`).join("; ")}.`} idle="It's not just how many red. What about the blue?" onClue={clue} />}
          <div className="ctl two">{pickd === null ? <button className="go ghost grow" onClick={draw}>Test: 20 draws each</button> : <button className="go grow" onClick={next}>{at < p.rounds.length - 1 ? "Next bags" : "Finish"}</button>}</div>
        </>
      )}>
      <div className="rl-bags">
        {R.bags.map((b, i) => (
          <button key={i} className={`rl-bag ${pickd !== null && i === R.best ? "best" : ""}`} onClick={() => choose(i)} aria-label={`Bag ${String.fromCharCode(65 + i)}: ${b.red} red, ${b.blue} blue`}>
            <span className="dots">{Array.from({ length: b.red + b.blue }, (_, k) => <i key={k} className={k < b.red ? "r" : "b"} />)}</span>
            <b>Bag {String.fromCharCode(65 + i)}</b>
          </button>
        ))}
      </div>
    </Room>
  );
}

export function ChoresGame({ p, onDone }: { p: ChoresP; onDone: Done }) {
  const [who, setWho] = useState<(number | null)[]>(p.chores.map(() => null));
  const [say, setSay] = useState("");
  const [tries, setTries] = useState(0);
  const [ok, setOk] = useState(false);
  const [clues, clue] = useClues();
  const mins = p.kids.map((_, k) => who.reduce<number>((s, w, i) => s + (w === k ? p.chores[i].min : 0), 0));
  const tap = (i: number) => { setWho((who) => who.map((w, j) => (j === i ? (w === null ? 0 : w + 1 >= p.kids.length ? null : w + 1) : w))); setSay(""); };
  function check() {
    setTries((t) => t + 1);
    if (who.some((w) => w === null)) return setSay("Every chore needs someone.");
    if (mins.every((m) => m === mins[0])) return setOk(true);
    setSay(`Not fair yet: ${p.kids.map((k, i) => `${k} ${mins[i]} min`).join(", ")}.`);
  }
  return (
    <Room top title="Share the chores" line={`Tap each chore to give it to ${p.kids.join(" or ")}. Everyone should work the same number of minutes.`}
      deck={ok ? (
        <Finish summary={`Fair: everyone works ${mins[0]} minutes.`} situation={`Shared ${p.chores.length} chores fairly.`} prompt="How did you make it fair?" good={tries <= 3 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Facts items={p.kids.map((k, i) => [k, `${mins[i]} min`] as [string, string])} />
          {say ? <SolLine text={say} /> : <Hint situation={`Chores ${p.chores.map((c) => c.min).join(",")} min; totals ${mins.join(",")}.`} idle="Add up all the minutes, then share them." onClue={clue} />}
          <div className="ctl"><button className="go grow" onClick={check}>Is it fair?</button></div>
        </>
      )}>
      <ul className="rl-chores">
        {p.chores.map((c, i) => (
          <li key={c.name}><button onClick={() => tap(i)} className={who[i] === null ? "" : `k${who[i]}`} aria-label={`${c.name}, ${c.min} minutes${who[i] === null ? "" : `, ${p.kids[who[i]!]}`}`}>
            <img src={pic(c.img)} alt="" /><span><b>{c.name}</b>{c.min} min</span><em>{who[i] === null ? "Tap to give" : p.kids[who[i]!]}</em>
          </button></li>
        ))}
      </ul>
    </Room>
  );
}

/* ===================== Plan it ===================== */

export function MorningGame({ p, onDone }: { p: MorningP; onDone: Done }) {
  const [plan, setPlan] = useState<string[]>([]);
  const [say, setSay] = useState("");
  const [tries, setTries] = useState(0);
  const [ok, setOk] = useState(false);
  const [clues, clue] = useClues();
  const T = Object.fromEntries(p.tasks.map((t) => [t.id, t]));
  const end = plan.reduce((s, id) => s + T[id].min, p.start);
  const add = (id: string) => { setPlan((pl) => (pl.includes(id) ? pl.filter((x) => x !== id) : [...pl, id])); setSay(""); };
  function check() {
    setTries((t) => t + 1);
    const miss = p.tasks.find((t) => t.must && !plan.includes(t.id));
    if (miss) return setSay(`You forgot: ${miss.name}.`);
    const bad = plan.find((id, i) => T[id].after && plan.indexOf(T[id].after!) > i);
    if (bad) return setSay(`${T[bad].name} has to come after ${T[T[bad].after!].name}.`);
    if (end > p.bus) return setSay(`You'd be done at ${hm(end)}. The bus leaves at ${hm(p.bus)}.`);
    setOk(true);
  }
  return (
    <Room top title="Ready on time" line={`You get up at ${hm(p.start)}. The school bus leaves at ${hm(p.bus)}. Tap the jobs in the order you'll do them; they line up at the top as your plan. Fun jobs only if there's time.`}
      deck={ok ? (
        <Finish summary={`Ready at ${hm(end)} with ${p.bus - end} minutes to spare.`} situation="Planned a school morning." prompt="How did you decide the order?" good={tries <= 2 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Facts items={[["Done at", plan.length ? hm(end) : "–"], ["Bus", hm(p.bus)], ["Spare", `${p.bus - end} min`]]} />
          {say ? <SolLine text={say} /> : <Hint situation={`Plan: ${plan.map((id) => T[id].name).join(", ")}; done at ${hm(end)}.`} idle="Which jobs need another one done first?" onClue={clue} />}
          <div className="ctl two"><button className="go ghost" onClick={() => setPlan([])} disabled={!plan.length}>Start again</button><button className="go grow" onClick={check} disabled={!plan.length}>Check my plan</button></div>
        </>
      )}>
      <ul className="rl-tasks">
        {[...plan.map((id) => T[id]), ...p.tasks.filter((t) => !plan.includes(t.id))].map((t) => {
          const k = plan.indexOf(t.id);
          return (
            <li key={t.id}><button onClick={() => add(t.id)} className={k >= 0 ? "on" : ""} aria-pressed={k >= 0}>
              <b className="n">{k >= 0 ? k + 1 : ""}</b><img src={pic(t.img)} alt="" />
              <span><b>{t.name}</b>{t.min} min{t.after ? ` · after ${T[t.after].name.toLowerCase()}` : ""}{t.must ? "" : " · fun, optional"}</span>
            </button></li>
          );
        })}
      </ul>
    </Room>
  );
}

export function PackGame({ p, onDone }: { p: PackP; onDone: Done }) {
  const [bag, setBag] = useState<string[]>([]);
  const [say, setSay] = useState("");
  const [tries, setTries] = useState(0);
  const [ok, setOk] = useState(false);
  const [clues, clue] = useClues();
  const kg = p.items.filter((i) => bag.includes(i.id)).reduce((s, i) => s + i.kg, 0);
  const covered = (n: string) => p.items.some((i) => bag.includes(i.id) && i.covers.includes(n));
  const NEED: Record<string, string> = { sun: "the sun", rain: "rain", cold: "the cold", wind: "wind", swim: "swimming", walk: "a hike" };
  function check() {
    setTries((t) => t + 1);
    const day = p.days.find((d) => d.needs.some((n) => !covered(n)));
    if (day) return setSay(`On ${day.day} you're not ready for ${NEED[day.needs.find((n) => !covered(n))!]}.`);
    if (kg > p.limit) return setSay(`The bag weighs ${kg} kg. The limit is ${p.limit} kg. What can do two jobs at once?`);
    setOk(true);
  }
  return (
    <Room top title="Pack for the trip" line={`Check the forecast and plans. Pack what you need for every day, but the bag can only hold ${p.limit} kg.`}
      deck={ok ? (
        <Finish summary={`Ready for every day, and the bag is ${kg} kg.`} situation="Packed for a trip using the forecast." prompt="How did you choose what to pack?" good={tries <= 3 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Facts items={[["Bag", `${fmt(kg)} of ${p.limit} kg`]]} />
          {say ? <SolLine text={say} /> : <Hint situation={`Packed: ${bag.join(", ")}; ${kg} of ${p.limit} kg.`} idle="Some things cover two needs." onClue={clue} />}
          <div className="ctl"><button className="go grow" onClick={check} disabled={!bag.length}>Zip the bag</button></div>
        </>
      )}>
      <div className="rl-days">{p.days.map((d) => <div key={d.day}><img src={pic(d.img)} alt="" /><b>{d.day}</b><span>{d.weather} · {d.plan}</span></div>)}</div>
      <div className="rl-items">{p.items.map((i) => <button key={i.id} className={bag.includes(i.id) ? "on" : ""} aria-pressed={bag.includes(i.id)} onClick={() => { setBag((b) => (b.includes(i.id) ? b.filter((x) => x !== i.id) : [...b, i.id])); setSay(""); }}><img src={pic(i.img)} alt="" /><b>{i.name}</b><span>{i.kg} kg</span></button>)}</div>
    </Room>
  );
}

/* ===================== Build and fix ===================== */

export function PlaneGame({ p, onDone }: { p: PlaneP; onDone: Done }) {
  const [d, setD] = useState({ wing: 1, clips: 0, nose: 0 });
  const [log, setLog] = useState<{ d: typeof d; dist: number; how: string; changed: number }[]>([]);
  const [clues, clue] = useClues();
  const last = log[log.length - 1];
  const hit = last && p.target - last.dist <= p.band && last.dist <= p.target;
  const out = !hit && log.length >= p.tests;
  const oneAtATime = log.slice(1).filter((t) => t.changed === 1).length;
  function test() {
    const f = flight(p, d);
    const prev = last?.d;
    const changed = prev ? (["wing", "clips", "nose"] as const).filter((k) => prev[k] !== d[k]).length : 0;
    setLog([...log, { d, dist: f.dist, how: f.how, changed }]);
  }
  const WING = ["Small", "Medium", "Large"];
  return (
    <Room top title="Paper plane lab" line={`Get the plane to land at the ${p.target} m line (within ${p.band} m). You have ${p.tests} test flights.`}
      deck={hit || out ? (
        <Finish summary={hit ? `Landed at ${last.dist} m in ${log.length} tests.${oneAtATime >= log.length - 2 ? " You changed one thing at a time, like a real engineer." : ""}` : `Out of test flights. Best: ${Math.max(...log.map((t) => t.dist))} m. The best design had ${WING[p.best.wing].toLowerCase()} wings and ${p.best.clips} clip${p.best.clips === 1 ? "" : "s"}.`}
          situation={`Tested paper plane designs, ${log.length} flights.`} prompt="Which change made the biggest difference, and how do you know?" good={!!hit && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="rl-knobs">
            <div><span>Wings</span><div className="seg">{WING.map((w, i) => <button key={w} className={d.wing === i ? "on" : ""} onClick={() => setD({ ...d, wing: i })}>{w}</button>)}</div></div>
            <div><span>Paper clips</span><Stepper value={d.clips} set={(n) => setD({ ...d, clips: n })} max={3} label="paper clips" /></div>
            {p.vars.includes("nose") && <div><span>Nose</span><div className="seg">{["Pointy", "Blunt"].map((w, i) => <button key={w} className={d.nose === i ? "on" : ""} onClick={() => setD({ ...d, nose: i })}>{w}</button>)}</div></div>}
          </div>
          {last ? <SolLine text={`${last.how} It flew ${last.dist} m.${last.changed > 1 ? " You changed more than one thing, so it's hard to tell which mattered." : ""}`} /> : <Hint situation={`Plane: wing ${d.wing}, clips ${d.clips}, nose ${d.nose}; target ${p.target} m.`} idle="Change one thing between tests." onClue={clue} />}
          <div className="ctl"><button className="go grow" onClick={test}>Test flight {log.length + 1} of {p.tests}</button></div>
        </>
      )}>
      <div className="rl-runway" aria-label="Flight distances">
        {Array.from({ length: p.target + 3 }, (_, m) => <i key={m} className={m === p.target ? "target" : ""} style={{ left: `${(m / (p.target + 2)) * 100}%` }}>{m % 2 === 0 || m === p.target ? m : ""}</i>)}
        {log.map((t, i) => ({ t, i })).filter(({ t, i }) => !log.slice(i + 1).some((u) => u.dist === t.dist)).map(({ t, i }) => <span key={i} className={`hit ${i === log.length - 1 ? "last" : ""}`} style={{ left: `${(Math.min(t.dist, p.target + 2) / (p.target + 2)) * 100}%` }} aria-label={`Flight ${i + 1}: ${t.dist} m`}>{i + 1}</span>)}
        <img src={pic("rocket")} alt="" className="rl-plane" />
      </div>
    </Room>
  );
}

export function BridgeGame({ p, onDone }: { p: BridgeP; onDone: Done }) {
  const [m, setM] = useState(0);
  const [s, setS] = useState(0);
  const [pil, setPil] = useState(0);
  const [log, setLog] = useState<{ held: number; cost: number }[]>([]);
  const [clues, clue] = useClues();
  const last = log[log.length - 1];
  const win = last && last.held >= p.load && last.cost <= p.budget;
  function test() { const st = strength(p, m, s, pil); setLog([...log, { held: Math.min(st, p.load), cost: bridgeCost(p, m, pil) }]); }
  return (
    <Room top title="Bridge test" line={`Build a bridge that holds ${p.load} toy cars and costs no more than $${p.budget}.`}
      deck={win ? (
        <Finish summary={`It held all ${p.load} cars for $${last.cost} after ${log.length} test${log.length > 1 ? "s" : ""}.`} situation="Designed and tested a bridge." prompt="Which change made your bridge strong enough, and was it worth the cost?" good={log.length <= 4 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="rl-knobs">
            <div><span>Material</span><div className="seg">{p.mats.map((x, i) => <button key={x.name} className={m === i ? "on" : ""} onClick={() => setM(i)}>{x.name} ${x.cost}</button>)}</div></div>
            <div><span>Shape</span><div className="seg">{p.shapes.map((x, i) => <button key={x.name} className={s === i ? "on" : ""} onClick={() => setS(i)}>{x.name}</button>)}</div></div>
            <div><span>Pillars (${p.pillarCost} each)</span><Stepper value={pil} set={setPil} max={2} label="pillars" /></div>
          </div>
          {last ? <SolLine text={last.held < p.load ? `It sagged after ${last.held} car${last.held === 1 ? "" : "s"}.${last.cost > p.budget ? ` And it cost $${last.cost}.` : ""}` : `It held, but it cost $${last.cost}. The budget is $${p.budget}.`} />
            : <Hint situation={`Bridge: ${p.mats[m].name}, ${p.shapes[s].name}, ${pil} pillars.`} idle="Test it, then change one thing." onClue={clue} />}
          <div className="ctl"><button className="go grow" onClick={test}>Test with {p.load} cars (${bridgeCost(p, m, pil)})</button></div>
        </>
      )}>
      <svg viewBox="0 0 300 140" className="rl-bridge" aria-hidden>
        <rect x="60" y="112" width="180" height="28" fill="var(--g-core)" /><path d="M70 122 q10 -6 20 0 t20 0 M150 128 q10 -6 20 0 t20 0" stroke="var(--g-core-deep)" strokeWidth="2" fill="none" opacity=".5" />
        <rect x="0" y="80" width="60" height="60" fill="var(--crust)" rx="6" /><rect x="240" y="80" width="60" height="60" fill="var(--crust)" rx="6" />
        {s === 2 ? <path d={`M60 80 Q150 ${last && last.held < p.load ? 60 : 30} 240 80`} fill="none" stroke="var(--ink)" strokeWidth={4 + m * 2} /> : null}
        <path d={`M60 80 Q150 ${last && last.held < p.load ? 115 : 80} 240 80`} fill="none" stroke={["var(--paper-3)", "var(--crust-d)", "var(--brass-deep)"][m]} strokeWidth={s === 1 ? 10 : 6} strokeDasharray={s === 1 ? "6 3" : undefined} />
        {Array.from({ length: pil }, (_, k) => <rect key={k} x={pil === 1 ? 146 : 115 + k * 62} y="80" width="8" height="60" fill="var(--ink-2)" />)}
        {Array.from({ length: Math.min(p.load, 12) }, (_, k) => <rect key={k} x={70 + k * 14} y={last && last.held < p.load && k >= last.held ? 92 : 68} width="10" height="8" rx="2" fill={k < (last?.held ?? 0) ? "var(--good)" : "var(--sauce)"} opacity={last ? 1 : 0.35} />)}
      </svg>
      {log.length > 0 && <ol className="rl-log">{log.map((t, i) => <li key={i}>Test {i + 1}: held {t.held} of {p.load}, ${t.cost}</li>)}</ol>}
    </Room>
  );
}

export function TorchGame({ p, onDone }: { p: TorchP; onDone: Done }) {
  const [state, setState] = useState<Record<string, "ok" | "bad" | "new">>({});
  const [tests, setTests] = useState(0);
  const [lit, setLit] = useState(false);
  const [say, setSay] = useState("");
  const [clues, clue] = useClues();
  const broken = (id: string) => p.broken.includes(id) && state[id] !== "new";
  function testPart(id: string) { setTests((t) => t + 1); setState({ ...state, [id]: p.broken.includes(id) ? "bad" : "ok" }); setSay(""); }
  function swap(id: string) { setState({ ...state, [id]: "new" }); setSay(""); }
  function tryTorch() {
    setTests((t) => t + 1);
    if (p.parts.some((x) => broken(x.id))) return setSay("Still dark. Something else is broken.");
    setLit(true);
  }
  return (
    <Room top title="Fix the torch" line={`The torch won't light. ${p.broken.length > 1 ? "Two parts are" : "One part is"} broken. Test parts with the tester, swap broken ones, and use as few tests as you can.`}
      deck={lit ? (
        <Finish summary={`It works! Fixed with ${tests} tests.`} situation={`Found ${p.broken.length} broken part(s) in a torch.`} prompt="How did you track down the fault?" good={tests <= p.parts.length + 1 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Facts items={[["Tests used", String(tests)]]} />
          {say ? <SolLine text={say} /> : <Hint situation={`Torch parts tested: ${JSON.stringify(state)}.`} idle="Test one part at a time." onClue={clue} />}
          <div className="ctl"><button className="go grow" onClick={tryTorch}>Switch the torch on</button></div>
        </>
      )}>
      <div className={`rl-torch ${lit ? "lit" : ""}`}>
        <svg viewBox="0 0 200 60" aria-hidden><rect x="10" y="18" width="130" height="24" rx="8" fill="var(--ink-2)" /><path d="M140 14 L180 4 L180 56 L140 46 Z" fill="var(--ink)" />{lit && <path d="M180 4 L200 -20 L200 80 L180 56 Z" fill="var(--brass)" opacity=".7" />}</svg>
        <ul>
          {p.parts.map((x) => (
            <li key={x.id} className={state[x.id] ?? ""}>
              <img src={pic(x.img)} alt="" /><b>{x.name}</b>
              <span>{state[x.id] === "ok" ? "Works" : state[x.id] === "bad" ? "Broken" : state[x.id] === "new" ? "New part" : "Not tested"}</span>
              <button className="go ghost" onClick={() => testPart(x.id)} disabled={!!state[x.id]}>Test</button>
              <button className="go ghost" onClick={() => swap(x.id)} disabled={state[x.id] === "new"}>Swap</button>
            </li>
          ))}
        </ul>
      </div>
    </Room>
  );
}

/* ===================== Real or fake? ===================== */

export function FlagsGame({ p, onDone }: { p: FlagsP; onDone: Done }) {
  const [at, setAt] = useState(0);
  const [on, setOn] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState<boolean[]>([]);
  const [clues, clue] = useClues();
  const P = p.posts[at];
  const done = score.length === p.posts.length && !checked;
  function check() { setChecked(true); setScore([...score, P.bits.every((b, i) => b.flag === on.includes(i))]); }
  function next() { setChecked(false); setOn([]); if (at < p.posts.length - 1) setAt(at + 1); }
  return (
    <Room top title="Warning signs" line={done ? "Every post checked." : "Tap every part of this post that's a warning sign. Some posts are fine."}
      deck={done ? (
        <Finish summary={`${score.filter(Boolean).length} of ${p.posts.length} posts read exactly right. Warning signs to look for: rushing you to share, no real source, old news, and claims that sound too good to be true.`} situation="Spotted warning signs in posts." prompt="What's the first thing you'd check next time?" good={score.filter(Boolean).length >= p.posts.length - 1 && clues < 2} clues={clues} onDone={onDone} />
      ) : checked ? (
        <><SolLine text={score[score.length - 1] ? "Exactly right." : "Have a look at the notes on each part."} /><div className="ctl"><button className="go grow" onClick={next}>Next post</button></div></>
      ) : (
        <>
          <Marks marks={score} total={p.posts.length} label={(i) => `Post ${i + 1}`} />
          <Hint situation={`Post by ${P.who}: ${P.bits.map((b) => b.text).join(" / ")}`} idle="Who posted it? Is it rushing you?" onClue={clue} />
          <div className="ctl"><button className="go grow" onClick={check}>{on.length ? `Done: ${plural(on.length, "warning sign")}` : "No warning signs here"}</button></div>
        </>
      )}>
      <article className="rl-post">
        <header><img src={pic("speech-balloon")} alt="" /><b>{P.who}</b></header>
        {P.bits.map((b, i) => (
          <button key={i} className={`${on.includes(i) ? "on" : ""} ${checked ? (b.flag ? "flag" : "ok") : ""}`} disabled={checked} aria-pressed={on.includes(i)} onClick={() => setOn((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i]))}>
            <span>{b.text}</span>{checked && <small>{b.why}</small>}
          </button>
        ))}
      </article>
    </Room>
  );
}

export function SourceGame({ p, onDone }: { p: SourceP; onDone: Done }) {
  const [at, setAt] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const [worst, setWorst] = useState<number | null>(null);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [clues, clue] = useClues();
  const R = p.rounds[at];
  const stage = best === null ? "best" : worst === null ? "worst" : "show";
  const done = marks.length === p.rounds.length && stage !== "show";
  function tap(i: number) {
    if (stage === "best") setBest(i);
    else if (stage === "worst" && i !== best) { setWorst(i); setMarks([...marks, R.best.includes(best!) && R.worst.includes(i)]); }
  }
  const list = (ks: number[]) => ks.map((k) => R.sources[k]).join(" or ");
  const verdict = () => {
    const b = best !== null && R.best.includes(best), w = worst !== null && R.worst.includes(worst);
    const head = b && w ? "Good thinking." : b || w ? "Half right." : "Not quite.";
    const fix = [!b && `Best to check: ${list(R.best)}.`, !w && `Trust least: ${list(R.worst)}.`].filter(Boolean).join(" ");
    return `${head} ${fix ? `${fix} ` : ""}${R.why}`;
  };
  function next() { setBest(null); setWorst(null); if (at < p.rounds.length - 1) setAt(at + 1); }
  return (
    <Room top title="Who would know?" line={done ? "All checked." : `${R.question} ${stage === "best" ? "Tap the BEST place to check." : stage === "worst" ? "Now tap the one to trust LEAST." : ""}`}
      deck={done ? (
        <Finish summary={`${marks.filter(Boolean).length} of ${p.rounds.length} questions sorted right.`} situation="Chose trustworthy sources." prompt="How do you decide whether to trust a source?" good={marks.filter(Boolean).length >= p.rounds.length - 1 && clues < 2} clues={clues} onDone={onDone} />
      ) : stage === "show" ? (
        <><SolLine text={verdict()} /><div className="ctl"><button className="go grow" onClick={next}>Next question</button></div></>
      ) : (
        <><Marks marks={marks} total={p.rounds.length} label={(i) => `Question ${i + 1}`} /><Hint situation={`Question: ${R.question}; sources: ${R.sources.join("; ")}`} idle="Who would actually know?" onClue={clue} /></>
      )}>
      <ul className="rl-sources">
        {R.sources.map((s, i) => (
          <li key={s}><button onClick={() => tap(i)} disabled={stage === "show"} className={`${best === i ? "best" : ""} ${worst === i ? "worst" : ""} ${stage === "show" && R.best.includes(i) ? "key-best" : ""} ${stage === "show" && R.worst.includes(i) ? "key-worst" : ""}`}>
            <span>{s}{stage === "show" && (R.best.includes(i) ? <small>Good place to check</small> : R.worst.includes(i) ? <small>Don&apos;t trust</small> : null)}</span>
            {best === i && <em>You: best</em>}{worst === i && <em>You: least</em>}
          </button></li>
        ))}
      </ul>
    </Room>
  );
}

export function ForwardGame({ p, onDone }: { p: ForwardP; onDone: Done }) {
  const [at, setAt] = useState(0);
  const [chose, setChose] = useState<number | null>(null);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [clues, clue] = useClues();
  const S = p.steps[at];
  const done = marks.length === p.steps.length && chose === null;
  function pickIt(i: number) { if (chose !== null) return; setChose(i); setMarks([...marks, S.options[i].good]); }
  function next() { setChose(null); if (at < p.steps.length - 1) setAt(at + 1); }
  return (
    <Room top title="Before you share" line="A message just arrived. Decide what to do, one step at a time."
      deck={done ? (
        <Finish summary={marks.every(Boolean) ? "Every choice kept people safe." : "Some choices could spread something untrue. Stopping to check is the move."} situation="Decided what to do with a forwarded message." prompt="What would you do if a message like this came to you?" good={marks.filter(Boolean).length >= p.steps.length - 1 && clues < 2} clues={clues} onDone={onDone} />
      ) : chose !== null ? (
        <><SolLine text={`${S.options[chose].good ? "Good call." : "Hmm."} ${S.options[chose].then}`} /><div className="ctl"><button className="go grow" onClick={next}>{at < p.steps.length - 1 ? "What next?" : "Finish"}</button></div></>
      ) : (
        <><Steps at={at} total={p.steps.length} /><Hint situation={`Message: ${p.story}; step: ${S.text}`} idle="What happens if it isn't true?" onClue={clue} /></>
      )}>
      <div className="rl-msg"><img src={pic("speech-balloon")} alt="" /><p>{p.story}</p></div>
      {!done && <div className="rl-options"><b>{S.text}</b>{S.options.map((o, i) => <button key={o.label} className={`go ghost ${chose === i ? (o.good ? "good" : "bad") : ""}`} onClick={() => pickIt(i)} disabled={chose !== null}>{o.label}</button>)}</div>}
    </Room>
  );
}

/* ===================== Ask AI well ===================== */

export function PromptGame({ p, onDone }: { p: PromptP; onDone: Done }) {
  const [on, setOn] = useState<number[]>([]);
  const [asks, setAsks] = useState(0);
  const [reply, setReply] = useState("");
  const [ok, setOk] = useState(false);
  const [clues, clue] = useClues();
  const prompt = on.map((i) => p.chips[i].text).join(", ");
  const AI_GUESS: Record<string, string> = { kind: "I wasn't sure what to make, so I wrote a short story", who: "about a random cat", detail: "doing nothing special", where: "somewhere plain", length: "that goes on for two pages", tone: "in a serious voice", rule: "and here are all the answers" };
  function ask() {
    setAsks((a) => a + 1);
    const missing = p.chips.filter((c) => c.need && !on.some((i) => p.chips[i] === c));
    const fluff = on.filter((i) => !p.chips[i].need).length;
    if (!missing.length) { setOk(true); setReply(`Here you go: exactly what you asked for (${prompt}).`); return; }
    setReply(`AI: "${missing.map((m) => AI_GUESS[m.fills] ?? "I guessed this part").join(", ")}."${fluff ? " Words like that didn't tell me anything." : ""}`);
  }
  return (
    <Room top title="Build the prompt" line={`You want: ${p.goal}. Tap the pieces to tell the AI exactly that.`}
      deck={ok ? (
        <Finish summary={`Got it in ${plural(asks, "ask")}. Clear pieces beat magic words.`} situation={`Built a prompt for: ${p.goal}`} prompt="What did the AI get wrong when a piece was missing?" good={asks <= 2 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="rl-prompt" aria-live="polite">{prompt || <em>Your prompt will appear here</em>}</div>
          {reply ? <SolLine text={reply} /> : <Hint situation={`Goal: ${p.goal}; prompt so far: ${prompt}`} idle="Say what you want, who it's about, and the details only you know." onClue={clue} />}
          <div className="ctl"><button className="go grow" onClick={ask} disabled={!on.length}>Ask the AI</button></div>
        </>
      )}>
      <div className="rl-chips">{p.chips.map((c, i) => <button key={c.text} className={on.includes(i) ? "on" : ""} aria-pressed={on.includes(i)} onClick={() => { setOn((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i])); setReply(""); }}>{c.text}</button>)}</div>
    </Room>
  );
}

export function BreakGame({ p, onDone }: { p: BreakP; onDone: Done }) {
  const [order, setOrder] = useState<number[]>([]);
  const [say, setSay] = useState("");
  const [tries, setTries] = useState(0);
  const [stage, setStage] = useState<"order" | "ai" | "done">("order");
  const [aiPick, setAiPick] = useState<number | null>(null);
  const [clues, clue] = useClues();
  const sorted = useMemo(() => [...p.steps].sort((a, b) => a.order - b.order), [p.steps]);
  function check() {
    setTries((t) => t + 1);
    const seq = order.map((i) => p.steps[i].order);
    const nonAi = seq.filter((_, k) => !p.steps[order[k]].ai);
    const firstBad = nonAi.findIndex((v, k) => k > 0 && v < Math.max(...nonAi.slice(0, k)));
    if (order.length < p.steps.length) return setSay("Put every step in the plan.");
    if (firstBad >= 0) return setSay("Something happens too early. What has to be done before it?");
    setSay(""); setStage("ai");
  }
  const aiIdx = p.steps.findIndex((s) => s.ai);
  return (
    <Room top title="Break it down" line={stage === "order" ? `Big job: ${p.job}. Tap the steps in the order you'd do them.` : stage === "ai" ? "Which ONE step is a good job for an AI helper?" : "Plan done."}
      deck={stage === "done" ? (
        <Finish summary={`${aiPick === aiIdx ? "Yes: AI is great for ideas and wording." : `The AI step was: "${p.steps[aiIdx].text}". AI is good for ideas; decisions about people, safety and money stay yours.`}`}
          situation={`Planned: ${p.job}.`} prompt="Why is that the step where AI helps, and not the others?" good={tries <= 2 && aiPick === aiIdx && clues < 2} clues={clues} onDone={onDone} />
      ) : stage === "ai" ? (
        <SolLine quiet text="Tap the step where AI helps most." />
      ) : (
        <>
          {say ? <SolLine text={say} /> : <Hint situation={`Job: ${p.job}; order so far: ${order.map((i) => p.steps[i].text).join(" > ")}`} idle="What has to happen before anything else?" onClue={clue} />}
          <div className="ctl two"><button className="go ghost" onClick={() => { setOrder([]); setSay(""); }} disabled={!order.length}>Start again</button><button className="go grow" onClick={check} disabled={!order.length}>Check the order</button></div>
        </>
      )}>
      <ul className="rl-tasks">
        {(stage === "order" ? [...order.map((i) => p.steps[i]), ...p.steps.filter((_, i) => !order.includes(i))] : sorted).map((s) => {
          const i = p.steps.indexOf(s);
          const k = order.indexOf(i);
          return (
            <li key={s.text}><button className={`${stage === "order" && k >= 0 ? "on" : ""} ${aiPick === i ? "on" : ""}`}
              onClick={() => { if (stage === "order") { setOrder((o) => (o.includes(i) ? o.filter((x) => x !== i) : [...o, i])); setSay(""); } else if (stage === "ai") { setAiPick(i); setStage("done"); } }}>
              <b className="n">{stage === "order" ? (k >= 0 ? k + 1 : "") : sorted.indexOf(s) + 1}</b><span><b>{s.text}</b></span>
            </button></li>
          );
        })}
      </ul>
    </Room>
  );
}
