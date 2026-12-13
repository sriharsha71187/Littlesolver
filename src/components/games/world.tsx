"use client";
/* eslint-disable @next/next/no-img-element */
// How-the-world-works and AI games.
import { useState } from "react";
import { AI_THINGS, CHAINS, CHEF_TASKS, FLOAT_THINGS, isGrumpy, MONSTER_COLORS, rampDistance, robotGuess, SHARE_THINGS, SURFACES, type ChainP, type ChefP, type FloatP, type Monster, type RampP, type ShadowP, type SortP, type TeachP } from "@/lib/games";
import { SolLine } from "../parts";
import { Finish, Hint, Marks, pic, Room, Skip, type Done } from "./kit";

const nice = (o: string) => o.replace("-", " ");

/* ---------- Sink or float ---------- */
export function FloatGame({ p, onDone }: { p: FloatP; onDone: Done }) {
  const [guess, setGuess] = useState<Record<number, boolean>>({});
  const [tested, setTested] = useState(false);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState(false);
  const right = p.things.filter((t) => guess[t] === FLOAT_THINGS[t].floats).length;
  return (
    <Room title="Sink or float" top line={tested ? `You predicted ${right} of ${p.things.length}. Tap one to see why.` : "Guess for each one: will it sink or float? Then test them all in the tank."}
      deck={over ? (
        <Finish summary={`${right} of ${p.things.length} predictions right.`} situation="Predicted and tested sink or float." prompt="Which one surprised you, and why do you think it happened?" good={right >= 4} clues={clues} onDone={onDone} />
      ) : (
        <>
          {tested ? <SolLine text={right === p.things.length ? "Every prediction right." : "Scientists learn most from the surprises."} />
            : <Hint situation={`Predicting ${p.things.map((t) => nice(FLOAT_THINGS[t].o)).join(", ")}.`} idle="Think about what each thing is made of." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {tested ? <button className="go grow" onClick={() => setOver(true)}>Done</button>
              : <button className="go grow" disabled={Object.keys(guess).length < p.things.length} onClick={() => setTested(true)}>Test them in the tank</button>}
          </div>
        </>
      )}>
      <div className="floats">
        {p.things.map((t) => {
          const F = FLOAT_THINGS[t];
          return (
            <div key={t} className={`fcard ${tested ? (guess[t] === F.floats ? "ok" : "bad") : ""}`}>
              <div className={`tank ${tested ? (F.floats ? "up" : "down") : ""}`}><img src={pic(F.o)} alt={nice(F.o)} /></div>
              {tested ? <p><b>{F.floats ? "Floats." : "Sinks."}</b> {F.why}</p> : (
                <div className="seg">
                  <button className={guess[t] === false ? "on" : ""} onClick={() => setGuess({ ...guess, [t]: false })}>Sinks</button>
                  <button className={guess[t] === true ? "on" : ""} onClick={() => setGuess({ ...guess, [t]: true })}>Floats</button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Room>
  );
}

/* ---------- Shadow catcher ---------- */
export function ShadowGame({ p, onDone }: { p: ShadowP; onDone: Done }) {
  const [i, setI] = useState(0);
  const [theta, setTheta] = useState(90);
  const [locked, setLocked] = useState(false);
  const [marks, setMarks] = useState<boolean[]>([]);
  const [clues, setClues] = useState(0);
  const done = marks.length === p.balls.length;
  const ball = p.balls[Math.min(i, p.balls.length - 1)];
  const cx = 170, ground = 190, H = 80;
  const elev = Math.max(8, theta <= 90 ? theta : 180 - theta);
  const len = Math.min(260, H / Math.tan((elev * Math.PI) / 180));
  const tip = cx + (theta < 90 ? 1 : theta > 90 ? -1 : 0) * len;
  const hit = Math.abs(tip - (cx + ball)) <= 12;
  const sx = cx - Math.cos((theta * Math.PI) / 180) * 150, sy = ground - Math.sin((theta * Math.PI) / 180) * 150;
  return (
    <Room title="Shadow catcher" line={done ? "Three shadows caught." : "Slide the sun across the sky until the tree's shadow just touches the ball."}
      deck={done ? (
        <Finish summary={`You caught ${marks.filter(Boolean).length} of ${marks.length}.`} situation="Moved the sun to set shadow length." prompt="When is your shadow longest in the day, and why?" good={marks.filter(Boolean).length >= 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Marks marks={marks} total={p.balls.length} label={(k) => `Ball ${k + 1}`} />
          {locked ? <SolLine text={hit ? "Caught it. The shadow touches the ball." : "Close, but not touching. See how the length changes as the sun moves."} />
            : <Hint situation={`Ball ${Math.abs(ball)} steps to the ${ball > 0 ? "right" : "left"} of the tree.`} idle="Low sun, long shadow. High sun, short shadow." onClue={() => setClues((c) => c + 1)} />}
          {!locked && <input type="range" min={12} max={168} value={theta} onChange={(e) => setTheta(Number(e.target.value))} aria-label="Sun position" />}
          <div className="ctl">
            {locked ? <button className="go grow" onClick={() => { setMarks([...marks, hit]); setI(i + 1); setLocked(false); setTheta(90); }}>{i + 1 === p.balls.length ? "Finish" : "Next ball"}</button>
              : <button className="go grow" onClick={() => setLocked(true)}>That&apos;s it</button>}
          </div>
        </>
      )}>
      <svg className="skysvg" viewBox="0 0 340 220" role="img" aria-label="A tree, its shadow and the sun">
        <rect width="340" height="220" fill="oklch(93% 0.04 230)" rx="14" />
        <rect y={ground} width="340" height="30" fill="oklch(85% 0.07 135)" />
        <path d={`M${cx - 4} ${ground} L${tip} ${ground} L${cx + 4} ${ground}`} stroke="oklch(35% 0.03 250 / .55)" strokeWidth="10" strokeLinecap="round" />
        <image href={pic("tree")} x={cx - 40} y={ground - H - 8} width="80" height="96" />
        <image href={pic("ball")} x={cx + ball - 14} y={ground - 26} width="28" height="28" />
        <image href={pic("sun")} x={sx - 18} y={sy - 18} width="36" height="36" />
      </svg>
    </Room>
  );
}

/* ---------- Who eats whom? ---------- */
export function ChainGame({ p, onDone }: { p: ChainP; onDone: Done }) {
  const C = CHAINS[p.chain];
  const [line, setLine] = useState<number[]>([]);
  const [tries, setTries] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState<null | boolean>(null);
  function check() {
    setTries(tries + 1);
    if (line.every((v, k) => v === k)) { setOver(true); return; }
    const k = line.findIndex((v, j) => v !== j);
    setNote(k === 0 ? `Does the ${C.names[line[0]]} eat anything here? Start with what makes its own food.` : `Would a ${C.names[line[k]]} eat a ${C.names[line[k - 1]]}?`);
    if (tries >= 2) { setLine(C.links.map((_, j) => j)); setOver(false); }
  }
  return (
    <Room title="Who eats whom?" line="Build the food chain. Start where the energy begins, then tap who eats it, and so on up."
      deck={over !== null ? (
        <Finish summary={over ? `${C.names.join(" → ")}.` : `Here it is: ${C.names.join(" → ")}.`} situation={`Food chain: ${C.names.join(", ")}.`} prompt="What would happen to the others if one link disappeared?" good={!!over && tries <= 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          {note ? <SolLine text={note} /> : <Hint situation={`Food chain with ${C.links.length} links.`} idle="Which one doesn't eat any of the others?" onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            <button className="go ghost" disabled={!line.length} onClick={() => { setLine(line.slice(0, -1)); setNote(null); }}>Undo</button>
            <button className="go grow" disabled={line.length < C.links.length} onClick={check}>Check the chain</button>
          </div>
        </>
      )}>
      <div className="chain">
        {C.links.map((_, k) => (
          <div key={k} className="clink">{line[k] !== undefined ? <><img src={pic(C.links[line[k]])} alt="" /><small>{C.names[line[k]]}</small></> : <small>{k === 0 ? "start" : ""}</small>}</div>
        ))}
      </div>
      <div className="pickrow">{p.shuffled.map((k) => <button key={k} disabled={line.includes(k) || over !== null} onClick={() => { setLine([...line, k]); setNote(null); }}><img src={pic(C.links[k])} alt="" /><small>{C.names[k]}</small></button>)}</div>
    </Room>
  );
}

/* ---------- Ramp roll ---------- */
export function RampGame({ p, onDone }: { p: RampP; onDone: Done }) {
  const [h, setH] = useState(3);
  const [s, setS] = useState(1);
  const [log, setLog] = useState<{ h: number; s: number; d: number }[]>([]);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState<null | boolean>(null);
  const last = log[log.length - 1];
  const parked = last && Math.abs(last.d - p.spot) <= p.width / 2;
  const out = !parked && log.length >= p.tries;
  const X = (d: number) => 90 + d * 2;
  return (
    <Room title="Ramp roll" top line={`Pick a ramp height and a floor. Let the car roll and stop it in the parking spot. You have ${p.tries} tries.`}
      deck={over !== null ? (
        <Finish summary={over ? `Parked in ${log.length} ${log.length === 1 ? "try" : "tries"}.` : "Out of tries. Look at your table: what changed the distance most?"} situation="Ramp height and surface experiment." prompt="What did you change between tries, and what did you learn?" good={!!over && log.length <= 3} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="knobs">
            <div><small>Height</small><div className="seg">{[1, 2, 3, 4, 5].map((v) => <button key={v} className={h === v ? "on" : ""} disabled={parked || out} onClick={() => setH(v)}>{v}</button>)}</div></div>
            <div><small>Floor</small><div className="seg">{SURFACES.map((f, k) => <button key={f.id} className={s === k ? "on" : ""} disabled={parked || out} onClick={() => setS(k)}>{f.name}</button>)}</div></div>
          </div>
          {parked ? <SolLine text="Parked right in the spot." /> : out ? <SolLine text="That was the last try." /> : last ? <SolLine text={last.d < p.spot ? "Stopped short. What would make it go further?" : "Went too far. What would slow it down?"} />
            : <Hint situation={`Ramp ${h} high on ${SURFACES[s].name}.`} idle="Change one thing at a time." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {parked || out ? <button className="go grow" onClick={() => setOver(!!parked)}>Done</button>
              : <button className="go grow" onClick={() => setLog([...log, { h, s, d: rampDistance(h, s) }])}>Let it roll</button>}
          </div>
        </>
      )}>
      <svg className="rampsvg" viewBox="0 0 340 130" role="img" aria-label="A ramp and a floor with a parking spot">
        <rect x="88" y="96" width="252" height="10" fill={["oklch(70% 0.09 20)", "oklch(75% 0.09 65)", "oklch(90% 0.04 220)"][s]} />
        <rect x={X(p.spot - p.width / 2)} y="92" width={p.width * 2} height="18" fill="var(--good)" opacity=".35" rx="3" />
        <polygon points={`10,96 90,96 10,${96 - h * 16}`} fill="var(--crust)" stroke="var(--ink)" strokeWidth="2" />
        {log.map((t, k) => <circle key={k} cx={X(t.d)} cy="113" r="2.5" fill="var(--muted)" />)}
        <image key={log.length} className={last ? "rolling" : ""} href={pic("car")} x={last ? X(last.d) - 14 : 10} y={last ? 72 : 96 - h * 16 - 24} width="28" height="28" />
      </svg>
      {log.length > 0 && <table className="tlog"><thead><tr><th>Try</th><th>Height</th><th>Floor</th><th>Rolled</th></tr></thead><tbody>{log.map((t, k) => <tr key={k}><td>{k + 1}</td><td>{t.h}</td><td>{SURFACES[t.s].name}</td><td>{t.d}</td></tr>)}</tbody></table>}
    </Room>
  );
}

/* ---------- Teach the robot ---------- */
export function MonsterPic({ m, face }: { m: Monster; face?: "grumpy" | "friendly" }) {
  const r = m.big ? 30 : 22;
  return (
    <svg viewBox="0 0 80 80" className="monster" aria-hidden="true">
      {m.horns && <><polygon points={`${40 - r * 0.6},${48 - r * 0.7} ${40 - r * 0.85},${48 - r - 14} ${40 - r * 0.2},${48 - r * 0.9}`} fill="var(--ink-2)" /><polygon points={`${40 + r * 0.6},${48 - r * 0.7} ${40 + r * 0.85},${48 - r - 14} ${40 + r * 0.2},${48 - r * 0.9}`} fill="var(--ink-2)" /></>}
      <circle cx="40" cy="48" r={r} fill={MONSTER_COLORS[m.color]} stroke="var(--ink)" strokeWidth="2" />
      {m.spots && <><circle cx={40 - r * 0.45} cy={48 + r * 0.4} r="3.5" fill="var(--ink-2)" opacity=".5" /><circle cx={40 + r * 0.5} cy={48 + r * 0.3} r="3" fill="var(--ink-2)" opacity=".5" /><circle cx={40 + r * 0.1} cy={48 + r * 0.65} r="2.5" fill="var(--ink-2)" opacity=".5" /></>}
      <circle cx="33" cy="44" r="3" fill="var(--ink)" /><circle cx="47" cy="44" r="3" fill="var(--ink)" />
      {face === "grumpy" && <path d="M33 58 Q40 52 47 58" stroke="var(--ink)" strokeWidth="2.5" fill="none" strokeLinecap="round" />}
      {face === "friendly" && <path d="M33 54 Q40 61 47 54" stroke="var(--ink)" strokeWidth="2.5" fill="none" strokeLinecap="round" />}
      {!face && <line x1="35" y1="56" x2="45" y2="56" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />}
    </svg>
  );
}
export function TeachGame({ p, onDone }: { p: TeachP; onDone: Done }) {
  const [sel, setSel] = useState<number[]>([]);
  const [results, setResults] = useState<(boolean | null)[] | null>(null);
  const [rounds, setRounds] = useState<number[]>([]);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState(false);
  const score = results ? results.filter((g, k) => g === isGrumpy(p.test[k], p.rule)).length : 0;
  function train() {
    const t = sel.map((k) => p.pool[k]);
    const r = p.test.map((m) => robotGuess(t, p.rule, m));
    setResults(r);
    setRounds([...rounds, r.filter((g, k) => g === isGrumpy(p.test[k], p.rule)).length]);
  }
  const best = Math.max(0, ...rounds);
  return (
    <Room title="Teach the robot" top line={results ? `The robot sorted ${p.test.length} monsters it had never seen. It got ${score} right.` : `The robot is learning which monsters are grumpy. Pick ${p.pickN} examples to teach it.`}
      deck={over ? (
        <Finish summary={`Best result: ${best} of ${p.test.length}. AI learns only from the examples it's given.`} situation="Picked training examples for a simple learning robot." prompt="Why did your robot get some wrong, or why did it do well?" good={best >= p.test.length - 1} clues={clues} onDone={onDone} />
      ) : results ? (
        <>
          <SolLine text={score >= p.test.length - 1 ? "Great teaching. Your examples showed the robot what really matters." : "The robot copied a pattern from your examples that isn't the real reason. Try different examples."} />
          <div className="ctl">
            {score < p.test.length - 1 && rounds.length < 3 && <button className="go ghost grow" onClick={() => { setResults(null); setSel([]); }}>Teach it again</button>}
            <button className="go grow" onClick={() => setOver(true)}>Done</button>
          </div>
        </>
      ) : (
        <>
          <Hint situation={`Picked ${sel.length} of ${p.pickN} examples.`} idle={`${sel.length} of ${p.pickN} picked.`} onClue={() => setClues((c) => c + 1)} />
          <div className="ctl"><button className="go grow" disabled={sel.length !== p.pickN} onClick={train}>Train the robot</button></div>
        </>
      )}>
      {!results ? (
        <div className="mons">
          {p.pool.map((m, k) => {
            const g = isGrumpy(m, p.rule);
            return <button key={k} className={`mon ${sel.includes(k) ? "on" : ""}`} onClick={() => setSel(sel.includes(k) ? sel.filter((x) => x !== k) : sel.length < p.pickN ? [...sel, k] : sel)}>
              <MonsterPic m={m} face={g ? "grumpy" : "friendly"} /><small className={g ? "g" : "f"}>{g ? "grumpy" : "friendly"}</small>
            </button>;
          })}
        </div>
      ) : (
        <div className="mons">
          {p.test.map((m, k) => {
            const g = isGrumpy(m, p.rule), guess = results[k];
            return <div key={k} className={`mon ${guess === g ? "ok" : "bad"}`}>
              <MonsterPic m={m} face={g ? "grumpy" : "friendly"} /><small>Robot: {guess === null ? "not sure" : guess ? "grumpy" : "friendly"}</small>
            </div>;
          })}
        </div>
      )}
    </Room>
  );
}

/* ---------- Robot chef ---------- */
export function ChefGame({ p, onDone }: { p: ChefP; onDone: Done }) {
  const T = CHEF_TASKS[p.task];
  const all = [...T.steps, ...T.extra];
  const card = (id: string) => all.find((s) => s.id === id)!;
  const [prog, setProg] = useState<string[]>([]);
  const [runs, setRuns] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [won, setWon] = useState(false);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState<null | boolean>(null);
  function run() {
    setRuns(runs + 1);
    const doneIds: string[] = [];
    for (const id of prog) {
      const s = card(id);
      if (!T.steps.includes(s)) { setNote(`The robot did "${s.text}". That didn't help make ${T.goal}. Take that card out.`); return; }
      if (!s.needs.every((n) => doneIds.includes(n))) { setNote(s.oops); return; }
      doneIds.push(id);
    }
    const miss = T.steps.find((s) => !doneIds.includes(s.id));
    if (miss) { setNote(`The robot stopped. It never did "${miss.text}".`); return; }
    setNote(null);
    setWon(true);
  }
  return (
    <Room title="Robot chef" top line={`${T.title}. The robot does exactly what the cards say, in order. Leave out cards that don't help.`}
      deck={over !== null ? (
        <Finish summary={over ? `The robot made ${T.goal}${runs === 1 ? " on the first run" : ` in ${runs} runs`}.` : "The robot needs very exact steps. Try it again another day."} situation={`Ordered instructions to ${T.title.toLowerCase()}.`} prompt="Why does a robot, or an AI, need such exact instructions?" good={!!over && runs <= 3} clues={clues} onDone={onDone} />
      ) : (
        <>
          {won ? <SolLine text={`It worked. The robot made ${T.goal}.`} /> : note ? <SolLine text={note} /> : <Hint situation={`${prog.length} cards in the program.`} idle="Tap cards in the order the robot should do them." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {won ? <button className="go grow" onClick={() => setOver(true)}>Done</button> : <>
              <button className="go ghost" disabled={!prog.length} onClick={() => { setProg(prog.slice(0, -1)); setNote(null); }}>Undo</button>
              <button className="go grow" disabled={!prog.length} onClick={run}>Run the robot</button>
              {runs >= 4 && <Skip onClick={() => setOver(false)} />}
            </>}
          </div>
        </>
      )}>
      <ol className="recipe">{prog.length ? prog.map((id, k) => <li key={k}><button onClick={() => { setProg(prog.filter((_, j) => j !== k)); setNote(null); }}>{card(id).text}</button></li>) : <small>No steps yet.</small>}</ol>
      <div className="stepcards">{p.cards.filter((id) => !prog.includes(id)).map((id) => <button key={id} onClick={() => { setProg([...prog, id]); setNote(null); }}>{card(id).text}</button>)}</div>
    </Room>
  );
}

/* ---------- Sorting games: Spot the AI, Safe to share? ---------- */
export function SortGame({ p, onDone, title, line, items, yes, no, prompt, situation }: {
  p: SortP; onDone: Done; title: string; line: string; items: { text: string; yes: boolean; why: string }[]; yes: string; no: string; prompt: string; situation: string;
}) {
  const [k, setK] = useState(0);
  const [ans, setAns] = useState<boolean[]>([]);
  const [clues, setClues] = useState(0);
  const [over, setOver] = useState(false);
  const done = k === p.items.length;
  const cur = items[p.items[Math.min(k, p.items.length - 1)]];
  const answered = ans.length > k;
  const right = ans.filter((a, j) => a === items[p.items[j]].yes).length;
  return (
    <Room title={title} line={line}
      deck={over ? (
        <Finish summary={`${right} of ${p.items.length} sorted right.`} situation={situation} prompt={prompt} good={right >= p.items.length - 1} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Marks marks={ans.map((a, j) => a === items[p.items[j]].yes)} total={p.items.length} label={() => ""} />
          {answered ? <SolLine text={`${ans[k] === cur.yes ? "Yes." : "Not this time."} ${cur.why}`} />
            : done ? <SolLine text={`${right} of ${p.items.length} right.`} />
            : <Hint situation={`Sorting: "${cur.text}".`} idle="Read it, then choose." onClue={() => setClues((c) => c + 1)} />}
          <div className="ctl">
            {done ? <button className="go grow" onClick={() => setOver(true)}>Done</button>
              : answered ? <button className="go grow" onClick={() => setK(k + 1)}>Next</button>
              : <><button className="go ghost grow" onClick={() => setAns([...ans, true])}>{yes}</button><button className="go ghost grow" onClick={() => setAns([...ans, false])}>{no}</button></>}
          </div>
        </>
      )}>
      <div className={`sortcard ${answered ? (ans[k] === cur.yes ? "ok" : "bad") : ""}`}>{done ? <small>All sorted</small> : <b>{cur.text}</b>}</div>
    </Room>
  );
}
export function IsAiGame({ p, onDone }: { p: SortP; onDone: Done }) {
  return <SortGame p={p} onDone={onDone} title="Spot the AI" line="Does it use AI? AI learns from examples to recognise, predict or understand. Plain machines just follow fixed steps."
    items={AI_THINGS.map((t) => ({ text: t.text, yes: t.ai, why: t.why }))} yes="Uses AI" no="No AI" prompt="What's one thing you use that you think has AI inside?" situation="Sorted things into AI and not AI." />;
}
export function ShareGame({ p, onDone }: { p: SortP; onDone: Done }) {
  return <SortGame p={p} onDone={onDone} title="Safe to share?" line="Would you type this into a chatbot? Some things are fine to ask. Some things stay private."
    items={SHARE_THINGS.map((t) => ({ text: t.text, yes: t.ok, why: t.why }))} yes="OK to type" no="Keep private" prompt="What would you do if a chatbot asked where you live?" situation="Sorted what is safe to tell a chatbot." />;
}
