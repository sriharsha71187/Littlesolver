"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { Explain, Guide, NAMES, Placard, SolLine } from "./parts";

const img = (n: string) => `/exhibits/${n}.webp`;

/* ---------- Gallery 1: guess the jar ---------- */
export const JAR_COUNT = 87;
const MARBLES = (() => {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cols = ["var(--orange)", "var(--brass)", "var(--sauce)", "var(--wall)", "var(--cheese)"];
  const out: { x: number; y: number; c: string }[] = [];
  for (let row = 0, n = 0; n < JAR_COUNT; row++)
    for (let k = 0; k < 9 && n < JAR_COUNT; k++, n++)
      out.push({ x: 58 + k * 13 + (row % 2 ? 6 : 0) + (rnd() * 3 - 1.5), y: 226 - row * 13 + (rnd() * 3 - 1.5), c: cols[(n * 7) % 5] });
  return out;
})();

export function Jar({ className = "jar" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 240 250" role="img" aria-label="A glass jar full of marbles">
      <rect x="44" y="40" width="152" height="202" rx="20" fill="var(--glass)" stroke="var(--ink)" strokeWidth="3" />
      {MARBLES.map((m, i) => (
        <g key={i}><circle cx={m.x} cy={m.y} r="6.2" fill={m.c} /><circle cx={m.x - 2} cy={m.y - 2} r="1.6" fill="var(--enamel)" opacity=".7" /></g>
      ))}
      <rect x="66" y="22" width="108" height="22" fill="var(--brass)" />
      <rect x="66" y="38" width="108" height="6" fill="var(--brass-d)" />
      <rect x="56" y="58" width="9" height="160" rx="4.5" fill="var(--enamel)" opacity=".75" />
    </svg>
  );
}

export function Warmup({ onDone }: { onDone: (r: { guess: number; off: number; explained: boolean }) => void }) {
  const [guess, setGuess] = useState(60);
  const [locked, setLocked] = useState(false);
  const off = Math.abs(guess - JAR_COUNT);
  return (
    <>
      <div className="stage terr">
        <Placard no="Exhibit 1.4" title="Guess the jar" line="How many marbles? Don’t count them all." />
        <div className="plinth enter"><Jar /></div>
      </div>
      <div className="deck">
        {!locked ? (
          <>
            <div className="ctl">
              <button className="push" onClick={() => setLocked(true)}>Lock it in</button>
              <div className="readout" style={{ flex: 1 }}>
                <b>{guess}</b>
                <input type="range" min={10} max={200} value={guess} onChange={(e) => setGuess(+e.target.value)} aria-label="Your guess" />
              </div>
            </div>
            <Guide exhibit="warm" situation="A jar of marbles in rows of about 9; the child has not locked a guess yet." idle="Guess first. Press me if you want a trick." />
          </>
        ) : (
          <>
            <div className="flaps" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
              <div className="flap"><b>{guess}</b><span>Your guess</span></div>
              <div className="flap"><b>{JAR_COUNT}</b><span>In the jar</span></div>
            </div>
            <Explain exhibit="warm" situation={`The child guessed ${guess}; the jar holds ${JAR_COUNT}.`}
              prompt={`${off <= 9 ? "Within 10. Sharp guess." : `Off by ${off}.`} How did you decide?`} placeholder="I counted one row, then..."
              onSaved={() => {}} done={<button className="go" onClick={() => onDone({ guess, off, explained: true })}>Next gallery</button>} />
          </>
        )}
      </div>
    </>
  );
}

/* ---------- Gallery 2: fair shares ---------- */
function Pizza({ cut }: { cut: boolean }) {
  return (
    <svg viewBox="-40 -40 80 80" aria-hidden="true">
      <circle r="37" fill="var(--crust-d)" /><circle r="36" cy="-1" fill="var(--crust)" /><circle r="29" fill="var(--sauce)" />
      <circle r="27" fill="var(--cheese)" opacity=".5" />
      <circle cx="-11" cy="-9" r="5" fill="var(--sauce)" /><circle cx="12" cy="-3" r="4.5" fill="var(--sauce)" /><circle cx="-1" cy="13" r="5" fill="var(--sauce)" />
      <path d="M-26 -14 A30 30 0 0 1 -6 -29" stroke="var(--enamel)" strokeWidth="3" fill="none" opacity=".6" strokeLinecap="round" />
      {cut && [0, 1, 2, 3].map((i) => {
        const a = (i * Math.PI) / 4, x = Math.cos(a) * 36, y = Math.sin(a) * 36;
        return <line key={i} x1={-x} y1={-y} x2={x} y2={y} stroke="var(--crust-d)" strokeWidth="2.5" />;
      })}
    </svg>
  );
}

export function Shares({ onDone }: { onDone: (r: { noClue: boolean; idea: string }) => void }) {
  const [cut, setCut] = useState([false, false, false]);
  const [plates, setPlates] = useState([0, 0, 0, 0, 0]);
  const [clues, setClues] = useState(0);
  const [idea, setIdea] = useState("");
  const total = cut.filter(Boolean).length * 8;
  const left = total - plates.reduce((a, b) => a + b, 0);
  const allCut = cut.every(Boolean);
  const stuck = allCut && left < plates.length; // answer key: equal plates and fewer leftovers than friends
  return (
    <>
      <div className="stage terr">
        <Placard no="Exhibit 2.1" title="Fair shares" line="3 pizzas, 5 friends. Can everyone get the same?" />
        <div className="plinth enter">
          <div className="case-row">
            {cut.map((c, i) => (
              <button key={i} className="pzb" onClick={() => setCut(cut.map((v, j) => (j === i ? true : v)))} aria-label={c ? "Pizza cut into 8" : `Cut pizza ${i + 1}`}><Pizza cut={c} /></button>
            ))}
          </div>
          <div className="plates">
            {plates.map((n, i) => (
              <div className="plate" key={i}>
                <div className="dish" aria-label={`${NAMES[i]} has ${n} slices`}>
                  {Array.from({ length: Math.min(n, 6) }, (_, k) => (
                    <img key={k} src={img("pizza")} alt="" style={{ left: 8 + (k % 3) * 7, top: 6 + Math.floor(k / 3) * 14 }} />
                  ))}
                </div>
                <small>{NAMES[i]}</small>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="deck">
        {stuck ? (
          <>
            <div className="flaps">{plates.map((n, i) => <div className="flap" key={i}><b>{n}</b><span>{NAMES[i]}</span></div>)}</div>
            <Explain exhibit="shares" situation={`All 3 pizzas cut into 8; each of 5 friends has ${plates[0]} slices and ${left} slices are left.`}
              prompt={`Everyone has ${plates[0]}, and ${left} are left. What should Mia do?`} placeholder="Mia could..."
              onSaved={setIdea} done={<button className="go" onClick={() => onDone({ noClue: clues === 0, idea })}>Next gallery</button>} />
          </>
        ) : (
          <>
            <div className="ctl">
              <button className="push" onClick={() => {
                if (!allCut) { const i = cut.indexOf(false); setCut(cut.map((v, j) => (j === i ? true : v))); }
                else setPlates(plates.map((n) => n + 1));
              }}>{allCut ? "Deal a round" : "Cut a pizza"}</button>
              <div className="readout"><b>{allCut ? left : total}</b><span>{allCut ? "slices left in the case" : "slices cut"}</span></div>
            </div>
            <Guide exhibit="shares" onClue={() => setClues((c) => c + 1)}
              situation={allCut ? `All cut, ${left} slices left in the case, plates have ${plates[0]} each.` : `${cut.filter(Boolean).length} of 3 pizzas cut so far.`}
              idle="Try it first. Press me if you get stuck." />
          </>
        )}
      </div>
    </>
  );
}

/* ---------- Gallery 3: lab wing ---------- */
export function LabPick({ onPick }: { onPick: (w: "melt" | "ai") => void }) {
  return (
    <>
      <div className="stage terr">
        <Placard no="Gallery 3" title="Pick a door" line="No points in here. Just finding out." />
        <div className="doors enter" style={{ marginBottom: 18 }}>
          <button className="door" onClick={() => onPick("melt")}><div className="arch"><img src={img("ice-cube")} alt="" /><span className="tag2">World wing</span></div><b>The melting race</b><span>Which ice cube gives up first?</span></button>
          <button className="door" onClick={() => onPick("ai")}><div className="arch"><img src={img("cookie")} alt="" /><span className="tag2">AI wing</span></div><b>Teach the sorter</b><span>It’s very sure. Is it right?</span></button>
        </div>
      </div>
      <div className="deck"><SolLine text="Pick the one you’re curious about. Tomorrow the other door is open too." quiet /></div>
    </>
  );
}

const LANES = [
  { k: "sun", label: "In the sun", rate: 4 },
  { k: "salt", label: "With salt", rate: 6 },
  { k: "shade", label: "In the shade", rate: 10 },
] as const;

export function Melt({ onDone }: { onDone: () => void }) {
  const [order, setOrder] = useState<string[]>([]);
  const [t, setT] = useState(0);
  const ranked = order.length === 3;
  const sky = (k: string) => k === "sun" ? <img src={img("sun")} alt="" />
    : k === "salt" ? <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><rect x="12" y="10" width="16" height="26" rx="4" fill="var(--salt)" stroke="var(--ink)" strokeWidth="2.5" /><rect x="12" y="4" width="16" height="8" fill="var(--muted)" /></svg>
    : <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true"><path d="M4 22 A16 16 0 0 1 36 22 Z" fill="var(--shade)" /><path d="M20 22 V38" stroke="var(--ink)" strokeWidth="2.5" /></svg>;
  return (
    <>
      <div className="stage terr">
        <Placard no="Exhibit 3.2" title="The melting race" line={ranked ? "Turn the clock to run the race." : "Tap the cubes in the order they’ll melt."} />
        <div className="plinth enter"><div className="race">
          {LANES.map(({ k, label, rate }) => (
            <button key={k} className="lane" aria-disabled={ranked} onClick={() => !ranked && !order.includes(k) && setOrder([...order, k])}>
              <div className="sky">{sky(k)}</div>
              <div className="cube"><img src={img("ice-cube")} alt="" style={{ transform: `scale(${Math.max(0.05, 1 - t / rate).toFixed(2)})` }} /></div>
              <div className="tray" /><span>{label}</span><b>{order.includes(k) ? order.indexOf(k) + 1 : ""}</b>
            </button>
          ))}
        </div></div>
      </div>
      <div className="deck">
        {ranked ? (
          <div className="readout"><b>{t} min</b><input type="range" min={0} max={10} value={t} onChange={(e) => setT(+e.target.value)} aria-label="Minutes on the clock" /></div>
        ) : <div className="readout"><b>{order.length} of 3</b><span>cubes ranked</span></div>}
        {ranked && t >= 10 ? (
          <Explain exhibit="melt" situation="Race finished: the sunny cube melted first, then the salted one, then the one in the shade."
            prompt={`${order[0] === "sun" ? "Your first pick won." : "The sunny one won."} Why did salt beat the shade?`} placeholder="I think salt..."
            onSaved={() => {}} done={<button className="go" onClick={onDone}>Leave the lab</button>} />
        ) : ranked ? <button className="go ghost" onClick={() => { setOrder([]); setT(0); }}>Change my order</button>
          : <Guide exhibit="melt" situation="Three ice cubes: one in the sun, one with salt, one in the shade. The child is ranking which melts first." idle="Make your prediction first." />}
      </div>
    </>
  );
}

export function AiSorter({ onDone }: { onDone: () => void }) {
  const [caught, setCaught] = useState(false);
  const [miss, setMiss] = useState(false);
  const [fed, setFed] = useState(0);
  const [trained, setTrained] = useState(false);
  const items = [
    { img: "pizza", label: "pizza", pct: "97%", red: false },
    { img: "cookie", label: "cookie", pct: "90%", red: false },
    { img: "cookie", label: trained ? "cookie" : "pizza", pct: trained ? "84%" : "92%", red: true },
  ];
  return (
    <>
      <div className="stage terr">
        <Placard no="Exhibit 3.5" title={trained ? "Test it again" : caught ? "Teach it" : "Spot the slip"}
          line={trained ? "Your examples changed its answer." : caught ? "Give it more cookies to learn from." : "The sorter is wrong once. Tap it."} />
        <div className="plinth enter"><div className="belt"><div className="items">
          {items.map((it, i) => (
            <button key={i} className={`item ${i === 2 && caught && !trained ? "slip" : ""} ${i === 2 && trained ? "fixed" : ""}`}
              aria-label={`Sorter says ${it.label}, ${it.pct} sure`}
              onClick={() => { if (caught || trained) return; if (i === 2) { setCaught(true); setMiss(false); } else setMiss(true); }}>
              <span className="tag3">{it.label}<small>{it.pct}</small></span>
              <img className={it.red ? "red" : ""} src={img(it.img)} alt="" />
            </button>
          ))}
        </div></div></div>
      </div>
      <div className="deck">
        {trained ? (
          <><SolLine text="92% sure, and still wrong. Sure is not the same as right." /><button className="go" onClick={onDone}>Leave the lab</button></>
        ) : caught ? (
          <>
            <div className="bins"><div className="bin"><b>6</b><span>pizza examples</span></div><div className="bin"><b>{2 + fed}</b><span>cookie examples</span></div></div>
            <div className="feed">{[0, 1, 2].map((i) => (
              <button key={i} disabled={fed > i} onClick={() => setFed((f) => Math.min(3, f + 1))} aria-label="Add a cookie example">
                <img src={img("cookie")} alt="" className={i === 1 ? "red" : ""} style={i === 1 ? { filter: "hue-rotate(-28deg) saturate(1.8)" } : undefined} />
              </button>
            ))}</div>
            <button className="go" disabled={fed < 3} onClick={() => setTrained(true)}>Retrain the sorter</button>
          </>
        ) : miss ? <SolLine text="That one looks right. Look for the label that doesn’t match." />
          : <Guide exhibit="ai" situation="A food sorter labels a pizza slice, a cookie, and a red cookie it calls pizza at 92 percent." idle="Find it yourself first." />}
      </div>
    </>
  );
}
