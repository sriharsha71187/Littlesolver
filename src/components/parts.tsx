"use client";
import { createContext, useContext, useState } from "react";
import { askSol, readAloud, type ExhibitId } from "@/lib/sol";

export const NAMES = ["Mia", "Leo", "Ana", "Sam", "Kai", "Zoe", "Raj", "Ivy"];

// Today's date and the child's level for the exhibit on screen, so Sol knows which puzzle it is.
export const PuzzleCtx = createContext<{ date: string; level: number; room: number; last: boolean; free?: boolean; game?: string; seed?: string }>({ date: "", level: 3, room: 1, last: false });

// The button that ends an exhibit: on to the next room, or to the exit after the last one.
export function NextRoom({ onClick }: { onClick: () => void }) {
  const { last, free } = useContext(PuzzleCtx);
  return <button className="go" onClick={onClick}>{free ? "Back to games" : last ? "To the exit" : "Next room"}</button>;
}

export function Speaker() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function Handset() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M9 4c-3 1-5 4-4 8 2 7 8 13 15 15 4 1 7-1 8-4l-5-4-3 2c-3-1-6-4-7-7l2-3z" fill="var(--ink)" />
    </svg>
  );
}

export function Band({ steps, at, onBack }: { steps: { id: string; mins: number; done: boolean }[]; at: number; onBack: () => void }) {
  return (
    <div className="band sign">
      <button className="back" onClick={onBack} aria-label="Back to the floor plan">Plan</button>
      <div>
        <div className="track" aria-hidden="true" style={{ gridTemplateColumns: steps.map((s) => `${s.mins}fr`).join(" ") }}>
          {steps.map((s, i) => <i key={s.id} className={s.done ? "d" : i === at ? "on" : ""} />)}
        </div>
        <small>Room {at + 1} of {steps.length}</small>
      </div>
      <div className="mins">{steps.filter((s) => !s.done).reduce((m, s) => m + s.mins, 0)}<small>min left</small></div>
    </div>
  );
}

export function Placard({ title, line }: { no?: string; title: string; line: string }) {
  const { room, free } = useContext(PuzzleCtx);
  const no = free ? "Free play" : `Exhibit ${room}`;
  return (
    <div className="placard">
      <span className="no">{no}</span>
      <h2>{title}</h2>
      <button className="say" onClick={() => readAloud(`${title}. ${line}`)} aria-label="Read this label aloud"><Speaker /></button>
      <p>{line}</p>
    </div>
  );
}

export function SolLine({ text, quiet }: { text: string; quiet?: boolean }) {
  return <div className={`line ${quiet ? "quiet" : ""}`} aria-live="polite"><b>Sol, your audio guide</b>{text}</div>;
}

// The brass handset: a clue only when the child asks, one sentence at a time.
export function Guide({ exhibit, situation, idle, onClue }: {
  exhibit: ExhibitId; situation: string; idle: string; onClue?: () => void;
}) {
  const ctx = useContext(PuzzleCtx);
  const [level, setLevel] = useState(0);
  const [text, setText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function ask() {
    if (busy) return;
    const next = level + 1;
    setLevel(next);
    setBusy(true);
    onClue?.();
    const t = await askSol({ exhibit, mode: "hint", hintLevel: next, situation, ...ctx });
    setText(t);
    setBusy(false);
    readAloud(t);
  }
  return (
    <div className="guide">
      <button className={`handset ${level ? "" : "ping"}`} onClick={ask} aria-label="Ask Sol for a clue"><Handset /></button>
      <div className={busy ? "thinking" : ""}><SolLine text={busy ? "Thinking..." : text ?? idle} quiet={!text} /></div>
    </div>
  );
}

// Explain-back: the child writes a reason, Sol answers with one follow-up question.
export function Explain({ exhibit, situation, prompt, placeholder, done, onSaved }: {
  exhibit: ExhibitId; situation: string; prompt: string; placeholder: string; done: React.ReactNode; onSaved: (text: string) => void;
}) {
  const ctx = useContext(PuzzleCtx);
  const [value, setValue] = useState("");
  const [reply, setReply] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function send() {
    if (!value.trim()) { setReply("Any idea counts. Try one, even a silly one."); return; }
    setBusy(true);
    onSaved(value.trim());
    const t = await askSol({ exhibit, mode: "followup", hintLevel: 1, situation, childText: value.trim(), ...ctx });
    setReply(t);
    setBusy(false);
    readAloud(t);
  }
  return (
    <>
      <SolLine text={busy ? "Thinking..." : reply ?? prompt} />
      {reply && value.trim() ? done : (
        <div className="text">
          <textarea value={value} onChange={(e) => setValue(e.target.value)} aria-label={prompt} placeholder={placeholder} maxLength={300} />
          <button className="go" onClick={send} disabled={busy}>Tell Sol</button>
        </div>
      )}
    </>
  );
}
