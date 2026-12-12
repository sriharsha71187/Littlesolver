"use client";
// Shared pieces for the newer games: the room layout, round markers and the finish (explain-back) panel.
import { useContext, useRef } from "react";
import { GAME } from "@/lib/catalog";
import { pointsFor } from "@/lib/stats";
import type { GalleryId } from "@/lib/daily";
import { Explain, Guide, NextRoom, Placard, PuzzleCtx, SolLine } from "../parts";

export type Done = (r: { clues: number; good: boolean; idea?: string }) => void;
export const pic = (n: string) => `/exhibits/${n}.webp`;

function useRoom(): GalleryId {
  const { game } = useContext(PuzzleCtx);
  return (game && GAME[game]?.room) || "logic";
}

export function Room({ title, line, top, deck, children }: { title: string; line: string; top?: boolean; deck: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <div className={`stage terr ${top ? "top" : ""}`}>
        <Placard title={title} line={line} />
        <div className="plinth enter">{children}</div>
      </div>
      <div className="deck">{deck}</div>
    </>
  );
}

export function Marks({ marks, total, label }: { marks: (boolean | undefined)[]; total: number; label?: (i: number) => string }) {
  return (
    <div className="flaps" style={{ gridTemplateColumns: `repeat(${total},minmax(0,1fr))` }}>
      {Array.from({ length: total }, (_, i) => (
        <div className="flap" key={i}><b>{marks[i] === undefined ? "–" : marks[i] ? "✓" : "✗"}</b><span>{label ? label(i) : `Round ${i + 1}`}</span></div>
      ))}
    </div>
  );
}

export function Hint({ situation, idle, onClue }: { situation: string; idle: string; onClue: () => void }) {
  const room = useRoom();
  return <Guide exhibit={room} situation={situation} idle={idle} onClue={onClue} />;
}

export function Finish({ summary, situation, prompt, good, clues, onDone }: { summary: string; situation: string; prompt: string; good: boolean; clues: number; onDone: Done }) {
  const room = useRoom();
  const idea = useRef<string | undefined>(undefined);
  return (
    <>
      <SolLine text={summary} />
      <div className="pts" aria-label={`${pointsFor(good, clues)} skill points`}><b>+{pointsFor(good, clues)}</b> skill points{good && clues === 0 ? <em>Solved without a hint</em> : null}</div>
      <Explain exhibit={room} situation={situation} prompt={prompt} placeholder="I think..." onSaved={(t) => { idea.current = t; }}
        done={<NextRoom onClick={() => onDone({ clues, good, idea: idea.current })} />} />
    </>
  );
}

export function Skip({ onClick }: { onClick: () => void }) {
  return <button className="skip" onClick={onClick}>Skip this one</button>;
}
