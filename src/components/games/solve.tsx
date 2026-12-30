"use client";
/* eslint-disable @next/next/no-img-element */
// Problem solving room: one real-world problem, more than one step, answers the child builds rather than picks.
import { useState } from "react";
import { hm, type BusP, type FenceP, type PartyP, type PicnicP, type RecipeP, type SaveP } from "@/lib/problems";
import { SolLine } from "../parts";
import { Finish, Hint, pic, Room, type Done } from "./kit";

/* ---------- shared bits ---------- */
export function Stepper({ value, set, min = 0, max = 99, step = 1, label, unit = "" }: { value: number; set: (n: number) => void; min?: number; max?: number; step?: number; label: string; unit?: string }) {
  return (
    <div className="pstep" role="group" aria-label={label}>
      <button onClick={() => set(Math.max(min, value - step))} disabled={value <= min} aria-label={`Less ${label}`}>−</button>
      <output aria-live="polite">{value}{unit}</output>
      <button onClick={() => set(Math.min(max, value + step))} disabled={value >= max} aria-label={`More ${label}`}>+</button>
    </div>
  );
}
export function Steps({ at, total }: { at: number; total: number }) {
  return <div className="psteps" aria-label={`Step ${Math.min(at + 1, total)} of ${total}`}>{Array.from({ length: total }, (_, i) => <i key={i} className={i < at ? "done" : i === at ? "on" : ""}>Step {i + 1}</i>)}</div>;
}
export function Facts({ items }: { items: [string, string][] }) {
  return <dl className="pfacts">{items.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}
export function Meter({ label, have, need, money }: { label: string; have: number; need: number; money?: boolean }) {
  const over = money ? have > need : false;
  const ok = money ? have <= need : have >= need;
  return (
    <div className={`pmeter ${over ? "over" : ok ? "ok" : ""}`}>
      <span>{label}</span>
      <b>{money ? `$${have} of $${need}` : `${Math.min(have, 999)} of ${need}`}</b>
      <i style={{ width: `${Math.min(100, (have / Math.max(1, need)) * 100)}%` }} />
    </div>
  );
}
export const useClues = () => {
  const [clues, setClues] = useState(0);
  return [clues, () => setClues((c) => c + 1)] as const;
};

/* ---------- Picnic on a budget ---------- */
export function PicnicGame({ p, onDone }: { p: PicnicP; onDone: Done }) {
  const [n, setN] = useState<Record<string, number>>({});
  const [tries, setTries] = useState(0);
  const [say, setSay] = useState("");
  const [solved, setSolved] = useState(false);
  const [clues, clue] = useClues();
  const cost = p.items.reduce((s, it) => s + (n[it.id] ?? 0) * it.price, 0);
  const sum = (k: string) => p.items.filter((it) => it.kind === k).reduce((s, it) => s + (n[it.id] ?? 0) * it.feeds, 0);
  const food = sum("food"), drink = sum("drink"), treat = sum("treat");
  function check() {
    setTries((t) => t + 1);
    if (cost > p.budget) return setSay(`That costs $${cost}. It's $${cost - p.budget} over the budget. What could you swap for something cheaper?`);
    if (food < p.kids) return setSay(`Only ${food} of the ${p.kids} kids get food. Who goes hungry?`);
    if (drink < p.kids) return setSay(`Only ${drink} of the ${p.kids} kids get a drink.`);
    setSolved(true);
  }
  const line = `Plan a picnic for ${p.kids} kids with $${p.budget}. Everyone needs food and a drink. Treats are extra if money is left.`;
  return (
    <Room top title="Picnic on a budget" line={solved ? "The basket is packed." : line}
      deck={solved ? (
        <Finish summary={`Everyone eats and drinks for $${cost}${p.budget - cost ? `, with $${p.budget - cost} to spare` : ", exactly the budget"}.${treat ? " And there are treats." : ""}`}
          situation={`Planned a picnic for ${p.kids} kids on $${p.budget}.`} prompt="How did you decide what to buy?" good={tries <= 2 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="pmeters">
            <Meter label="Food" have={food} need={p.kids} />
            <Meter label="Drinks" have={drink} need={p.kids} />
            <Meter label="Spent" have={cost} need={p.budget} money />
          </div>
          {say ? <SolLine text={say} /> : <Hint situation={`Picnic for ${p.kids} kids, $${cost} of $${p.budget} spent, food for ${food}, drinks for ${drink}.`} idle="Each item says how many people it feeds." onClue={clue} />}
          <div className="ctl"><button className="go grow" disabled={cost === 0} onClick={check}>Pack the basket</button></div>
        </>
      )}>
      <ul className="shoplist">
        {p.items.map((it) => (
          <li key={it.id}>
            <img src={pic(it.img)} alt="" />
            <div><b>{it.name}</b><span>${it.price} · feeds {it.feeds}{it.kind === "treat" ? " · treat" : ""}</span></div>
            <Stepper value={n[it.id] ?? 0} set={(v) => { setN({ ...n, [it.id]: v }); setSay(""); }} max={12} label={it.name} />
          </li>
        ))}
      </ul>
    </Room>
  );
}

/* ---------- Catch the bus ---------- */
export function BusGame({ p, onDone }: { p: BusP; onDone: Done }) {
  const [step, setStep] = useState(0);
  const [bus, setBus] = useState<number | null>(null);
  const [leave, setLeave] = useState(p.answerBus - 30);
  const [say, setSay] = useState("");
  const [tries, setTries] = useState(0);
  const [clues, clue] = useClues();
  function checkBus() {
    if (bus === null) return;
    setTries((t) => t + 1);
    const arrive = bus + p.ride;
    if (arrive > p.mustArrive) return setSay(`That bus gets to ${p.place} at ${hm(arrive)}. Too late.`);
    if (bus !== p.answerBus) return setSay(`That one arrives at ${hm(arrive)}, on time. Is there a later bus that still makes it?`);
    setSay(`Yes. It arrives at ${hm(arrive)}, just in time.`);
    setStep(1);
  }
  function checkLeave() {
    setTries((t) => t + 1);
    const reach = leave + p.walk;
    if (reach > p.answerBus) return setSay(`Leaving at ${hm(leave)}, you reach the stop at ${hm(reach)}. The bus has gone.`);
    if (leave !== p.answerLeave) return setSay(`You'd wait ${p.answerBus - reach} minutes at the stop. Could you stay home a little longer?`);
    setStep(2);
  }
  const line = step === 0
    ? `You must be at ${p.place} by ${hm(p.mustArrive)}. The bus ride takes ${p.ride} minutes. Tap the latest bus that gets you there in time.`
    : `It takes ${p.walk} minutes to walk to the bus stop. What time should you leave home to catch the ${hm(p.answerBus)} bus?`;
  return (
    <Room top title="Catch the bus" line={step === 2 ? "You'll get there on time." : line}
      deck={step === 2 ? (
        <Finish summary={`Leave home at ${hm(p.answerLeave)}, catch the ${hm(p.answerBus)} bus, arrive at ${hm(p.answerBus + p.ride)}.`}
          situation={`Planned a bus trip to arrive by ${hm(p.mustArrive)}.`} prompt="Why does working backwards help?" good={tries <= 3 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Steps at={step} total={2} />
          {step === 1 && (
            <div className="ptime">
              <span>Leave home at</span>
              <Stepper value={leave} set={(v) => { setLeave(v); setSay(""); }} min={p.buses[0] - 60} max={p.buses[p.buses.length - 1]} step={5} label="leaving time" />
              <b>{hm(leave)}</b>
            </div>
          )}
          {say ? <SolLine text={say} /> : <Hint situation={step === 0 ? `Choosing a bus to arrive by ${hm(p.mustArrive)}.` : `Choosing when to leave for the ${hm(p.answerBus)} bus.`} idle={step === 0 ? "Work backwards from when you need to arrive." : "Count back from the bus time."} onClue={clue} />}
          <div className="ctl">
            {step === 0 ? <button className="go grow" disabled={bus === null} onClick={checkBus}>Take this bus</button>
              : <button className="go grow" onClick={checkLeave}>Leave at {hm(leave)}</button>}
          </div>
        </>
      )}>
      <div className="timetable">
        <div className="tt-h"><img src={pic("car")} alt="" /><b>Bus to {p.place}</b><span>every {p.every} min</span></div>
        <div className="tt-grid">
          {p.buses.map((b) => (
            <button key={b} className={b === bus ? "on" : step > 0 && b === p.answerBus ? "on" : ""} disabled={step > 0} onClick={() => { setBus(b); setSay(""); }}>{hm(b)}</button>
          ))}
        </div>
        <Facts items={[["Arrive by", hm(p.mustArrive)], ["Ride", `${p.ride} min`], ...(step > 0 ? [["Walk to stop", `${p.walk} min`] as [string, string]] : [])]} />
      </div>
    </Room>
  );
}

/* ---------- Fence the rabbit pen ---------- */
export function FenceGame({ p, onDone }: { p: FenceP; onDone: Done }) {
  const [w, setW] = useState(1);
  const [h, setH] = useState(1);
  const [tries, setTries] = useState(0);
  const [say, setSay] = useState("");
  const [built, setBuilt] = useState(false);
  const [clues, clue] = useClues();
  const used = 2 * (w + h), area = w * h;
  const best = Math.floor(p.fence / 4) * Math.ceil(p.fence / 2 - Math.floor(p.fence / 4));
  function build() {
    setTries((t) => t + 1);
    if (used > p.fence) return setSay(`That pen needs ${used} m of fence. You only have ${p.fence} m.`);
    if (area < p.need) return setSay(used < p.fence ? `Only ${area} squares inside. The rabbits need ${p.need}, and you still have ${p.fence - used} m of fence left.` : `Only ${area} squares inside. The rabbits need ${p.need}. Try a different shape with the same fence.`);
    setBuilt(true);
  }
  const max = p.maxSide;
  return (
    <Room top title="Fence the rabbit pen" line={built ? "The rabbits have room to hop." : `You have ${p.fence} m of fence. Make a rectangle pen with at least ${p.need} squares inside for the rabbits. Each square is 1\u00a0m by 1\u00a0m.`}
      deck={built ? (
        <Finish summary={`A ${w} by ${h} pen: ${area} squares inside, ${used} m of fence.${area === best ? " That's the most room possible." : ` The most room possible with ${p.fence} m is ${best} squares.`}`}
          situation={`Built a pen with ${p.fence} m of fence.`} prompt="What did you notice about long thin pens and square ones?" good={tries <= 2 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <div className="pmeters">
            <Meter label="Fence used" have={used} need={p.fence} money={false} />
            <Meter label="Space inside" have={area} need={p.need} />
          </div>
          <div className="ctl two">
            <div className="plab"><span>Width</span><Stepper value={w} set={(v) => { setW(v); setSay(""); }} min={1} max={max} label="width" unit=" m" /></div>
            <div className="plab"><span>Length</span><Stepper value={h} set={(v) => { setH(v); setSay(""); }} min={1} max={max} label="length" unit=" m" /></div>
          </div>
          {say ? <SolLine text={say} /> : <Hint situation={`Pen ${w} by ${h}, fence ${used} of ${p.fence} m, area ${area}, need ${p.need}.`} idle={used > p.fence ? `${used - p.fence} m too much fence.` : "Change the width and length."} onClue={clue} />}
          <div className="ctl"><button className="go grow" onClick={build}>Build the fence</button></div>
        </>
      )}>
      <div className="pen" style={{ gridTemplateColumns: `repeat(${max},1fr)` }} aria-label={`Pen ${w} by ${h}`}>
        {Array.from({ length: max * max }, (_, k) => {
          const x = k % max, y = Math.floor(k / max);
          const inside = x < w && y < h;
          const cls = inside ? `in${x === 0 ? " l" : ""}${y === 0 ? " t" : ""}${x === w - 1 ? " r" : ""}${y === h - 1 ? " b" : ""}${used > p.fence ? " bad" : ""}` : "";
          return <i key={k} className={cls}>{inside && x === 0 && y === 0 && <img src={pic("rabbit")} alt="" />}</i>;
        })}
      </div>
    </Room>
  );
}

/* ---------- Saving up ---------- */
export function SaveGame({ p, onDone }: { p: SaveP; onDone: Done }) {
  const [step, setStep] = useState(0);
  const [weeks, setWeeks] = useState(1);
  const [say, setSay] = useState("");
  const [tries, setTries] = useState(0);
  const [worth, setWorth] = useState<string | null>(null);
  const [clues, clue] = useClues();
  const per = step === 0 ? p.perWeek : p.perWeek + p.bonus;
  const answer = step === 0 ? p.weeks : p.weeksBonus;
  const total = p.have + per * weeks;
  function check() {
    setTries((t) => t + 1);
    if (total < p.price) return setSay(`After ${weeks} week${weeks > 1 ? "s" : ""} you'd have $${total}. Still $${p.price - total} short.`);
    if (weeks > answer) return setSay(`After ${weeks} weeks you'd have $${total}. Enough, but could you buy it sooner?`);
    setSay("");
    if (step === 0) { setStep(1); setWeeks(1); } else setStep(2);
  }
  const line = step === 0
    ? `${p.item[0].toUpperCase() + p.item.slice(1)} costs $${p.price}. You have $${p.have} and get $${p.perWeek} pocket money each week. How many weeks until you can buy it?`
    : step === 1 ? `Your grown-up offers $${p.bonus} more a week for watering the plants. Now you save $${p.perWeek + p.bonus} a week. How many weeks now?`
    : `Without the chore: ${p.weeks} weeks. With it: ${p.weeksBonus}. Is the chore worth it?`;
  const done = step === 2 && worth !== null;
  return (
    <Room top title="Saving up" line={line}
      deck={done ? (
        <Finish summary={p.weeks === p.weeksBonus ? "Funny: the chore doesn't make it any sooner here. Sometimes extra effort doesn't change the answer." : `The chore saves ${p.weeks - p.weeksBonus} week${p.weeks - p.weeksBonus > 1 ? "s" : ""}. Whether that's worth it is your call. There's no wrong answer to that part.`}
          situation={`Saved for ${p.item} at $${p.price}.`} prompt="Is the extra chore worth it? Why?" good={tries <= 3 && clues < 2} clues={clues} onDone={onDone} />
      ) : step === 2 ? (
        <>
          <SolLine text={`That's ${p.weeks - p.weeksBonus} week${p.weeks - p.weeksBonus === 1 ? "" : "s"} sooner. Would you do the chore?`} />
          <div className="ctl two">
            {["Yes, worth it", "No, I'd wait"].map((x) => <button key={x} className="go ghost grow" onClick={() => setWorth(x)}>{x}</button>)}
          </div>
        </>
      ) : (
        <>
          <Steps at={step} total={2} />
          <div className="ptime"><span>Weeks</span><Stepper value={weeks} set={(v) => { setWeeks(v); setSay(""); }} min={1} max={20} label="weeks" /></div>
          {say ? <SolLine text={say} /> : <Hint situation={`Saving $${per} a week from $${p.have} towards $${p.price}.`} idle="How much more do you still need?" onClue={clue} />}
          <div className="ctl"><button className="go grow" onClick={check}>Check {weeks} week{weeks > 1 ? "s" : ""}</button></div>
        </>
      )}>
      <div className="savings">
        <div className="sv-item"><img src={pic(p.img)} alt="" /><b>${p.price}</b></div>
        <div className="sv-bars" aria-hidden>
          {step < 2 && say && Array.from({ length: weeks + 1 }, (_, k) => {
            const v = p.have + per * k;
            return <i key={k} style={{ height: `${Math.min(100, (v / p.price) * 100)}%` }} className={v >= p.price ? "ok" : ""}><span>${v}</span></i>;
          })}
        </div>
        <Facts items={[["Have now", `$${p.have}`], ["Each week", `$${per}`]]} />
      </div>
    </Room>
  );
}

/* ---------- Party planner ---------- */
export function PartyGame({ p, onDone }: { p: PartyP; onDone: Done }) {
  const [step, setStep] = useState(0);
  const [val, setVal] = useState(1);
  const [say, setSay] = useState("");
  const [tries, setTries] = useState(0);
  const [clues, clue] = useClues();
  function check() {
    setTries((t) => t + 1);
    if (step === 0) {
      if (val * p.seats < p.guests) return setSay(`${val} tables seat ${val * p.seats}. ${p.guests - val * p.seats} guests have nowhere to sit.`);
      if (val > p.tables) return setSay(`Everyone sits, but ${val * p.seats - p.guests} seats are empty. Could you use fewer tables?`);
      setSay(""); setStep(1); setVal(1); return;
    }
    const cups = val * p.pack, need = p.guests * p.perGuest;
    if (cups < need) return setSay(`${val} packs is ${cups} cups. You need ${need}.`);
    if (val > p.packs) return setSay(`That's ${cups} cups for ${need}. Plenty, but one pack fewer would still be enough.`);
    setSay(""); setStep(2);
  }
  const line = step === 0
    ? `${p.guests} guests are coming. Each table seats ${p.seats}. How many tables do you need so everyone sits?`
    : `Cups come in packs of ${p.pack}. Each guest needs ${p.perGuest} cup${p.perGuest > 1 ? "s" : ""}. How many packs do you buy?`;
  const seated = step === 0 ? Math.min(p.guests, val * p.seats) : p.guests;
  const tables = step === 0 ? val : p.tables;
  return (
    <Room top title="Party planner" line={step === 2 ? "The party is ready." : line}
      deck={step === 2 ? (
        <Finish summary={`${p.tables} tables and ${p.packs} packs of cups, with ${p.leftover} cup${p.leftover === 1 ? "" : "s"} spare. Both times you had to round up.`}
          situation={`Planned tables and cups for ${p.guests} guests.`} prompt="Why did you round up instead of down?" good={tries <= 3 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          <Steps at={step} total={2} />
          <div className="ptime"><span>{step === 0 ? "Tables" : "Packs of cups"}</span><Stepper value={val} set={(v) => { setVal(v); setSay(""); }} min={1} max={20} label={step === 0 ? "tables" : "packs"} /></div>
          {say ? <SolLine text={say} /> : <Hint situation={step === 0 ? `Seating ${p.guests} guests at tables of ${p.seats}.` : `Buying cups in packs of ${p.pack} for ${p.guests * p.perGuest} cups.`} idle={step === 0 ? "Nobody stands at a party." : "You can't buy part of a pack."} onClue={clue} />}
          <div className="ctl"><button className="go grow" onClick={check}>Check</button></div>
        </>
      )}>
      <div className="tables">
        {Array.from({ length: Math.min(tables, 12) }, (_, t) => (
          <div className="ptable" key={t}>
            {Array.from({ length: p.seats }, (_, s) => <i key={s} className={t * p.seats + s < seated ? "sat" : ""} />)}
          </div>
        ))}
        {step === 0 && p.guests > seated && <div className="standing"><b>{p.guests - seated}</b> standing</div>}
      </div>
    </Room>
  );
}

/* ---------- Cook for more ---------- */
export function RecipeGame({ p, onDone }: { p: RecipeP; onDone: Done }) {
  const [vals, setVals] = useState<string[]>(p.lines.map(() => ""));
  const [checked, setChecked] = useState<boolean[] | null>(null);
  const [tries, setTries] = useState(0);
  const [clues, clue] = useClues();
  const want = p.lines.map((x) => (x.amount * p.cook) / p.serves);
  const all = checked?.every(Boolean);
  function check() {
    setTries((t) => t + 1);
    setChecked(vals.map((v, k) => Number(v) === want[k]));
  }
  return (
    <Room top title="Cook for more" line={all ? "Dinner is sorted." : `This ${p.dish} recipe serves ${p.serves}. You're cooking for ${p.cook}. Write the new amount for each ingredient.`}
      deck={all ? (
        <Finish summary={`Everything ${p.cook > p.serves ? "grew" : "shrank"} the same way: ${p.cook} people is ${p.cook / p.serves === Math.round(p.cook / p.serves) ? `${p.cook / p.serves} times` : `${p.cook}/${p.serves} of`} the recipe.`}
          situation={`Scaled a recipe from ${p.serves} to ${p.cook} people.`} prompt="How did you work out the new amounts?" good={tries <= 2 && clues < 2} clues={clues} onDone={onDone} />
      ) : (
        <>
          {checked ? <SolLine text={`${checked.filter(Boolean).length} of ${p.lines.length} right. Fix the ones marked.`} />
            : <Hint situation={`Scaling a recipe from ${p.serves} to ${p.cook} people.`} idle="Every ingredient changes in the same way." onClue={clue} />}
          <div className="ctl"><button className="go grow" disabled={vals.some((v) => v === "")} onClick={check}>Check the recipe</button></div>
        </>
      )}>
      <div className="rcp">
        <div className="rc-h"><span>Ingredient</span><span>For {p.serves}</span><span>For {p.cook}</span></div>
        {p.lines.map((x, k) => (
          <div className={`rc-row ${checked ? (checked[k] ? "ok" : "bad") : ""}`} key={x.name}>
            <span><img src={pic(x.img)} alt="" />{x.name}</span>
            <span>{x.amount}{x.unit && ` ${x.unit}`}</span>
            <label><input inputMode="numeric" pattern="[0-9]*" value={vals[k]} aria-label={`${x.name} for ${p.cook}`}
              onChange={(e) => { const v = e.target.value.replace(/[^0-9]/g, "").slice(0, 5); setVals(vals.map((o, j) => (j === k ? v : o))); setChecked(null); }} />{x.unit && <small>{x.unit}</small>}</label>
          </div>
        ))}
      </div>
    </Room>
  );
}
