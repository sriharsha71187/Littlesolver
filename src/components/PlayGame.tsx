"use client";
// Renders one game, whichever kind it is. Newer games build their own puzzle from a seed; the first
// games read theirs from a day built with that game forced into its room. Used by the games for the
// day and by free play, so both play every game the same way.
import { useMemo, useState } from "react";
import { buildDay, GALLERY_STRAND, type Levels } from "@/lib/daily";
import type { GameInfo } from "@/lib/catalog";
import { isNewGame } from "@/lib/games";
import GameView from "./games";
import FirstMove from "./FirstMove";
import { AskItWell, Balance, FindThemAll, PackCrate, PetsGrid, PlanBoard, Race, RememberPath, RuleMachine, Shares, Warmup, type Result } from "./exhibits";

export default function PlayGame({ game, date, seed, levels: now, onDone }: { game: GameInfo; date: string; seed: string; levels: Levels; onDone: (r: Result) => void }) {
  const g = game.room;
  // The level the game opened at. Finishing saves a new level while the result is still on screen,
  // and that must not swap the puzzle underneath it.
  const [levels] = useState(now);
  const level = levels[GALLERY_STRAND[g]];
  // Built once per game and puzzle, so a level change after finishing doesn't reshuffle the screen.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const day = useMemo(() => buildDay(date, levels, { [g]: game.id }), [date, game.id, seed]);
  if (isNewGame(game.id)) return <><FirstMove id={game.id} /><GameView id={game.id} seed={seed} level={level} onDone={onDone} /></>;
  return <>
    <FirstMove id={game.id} />
    {g === "warm" && <Warmup p={day.warm} date={day.date} onDone={onDone} />}
    {g === "core" && day.core.kind === "shares" && <Shares p={day.core} onDone={onDone} />}
    {g === "core" && day.core.kind === "balance" && <Balance p={day.core} onDone={onDone} />}
    {g === "logic" && day.logic.kind === "rules" && <RuleMachine p={day.logic} onDone={onDone} />}
    {g === "logic" && day.logic.kind === "pets" && <PetsGrid p={day.logic} onDone={onDone} />}
    {g === "space" && <PackCrate p={day.space} onDone={onDone} />}
    {g === "memory" && <RememberPath p={day.memory} onDone={onDone} />}
    {g === "attention" && <FindThemAll p={day.attention} onDone={onDone} />}
    {g === "world" && <Race p={day.world} onDone={onDone} />}
    {g === "ai" && day.ai.kind === "plan" && <PlanBoard p={day.ai} onDone={onDone} />}
    {g === "ai" && day.ai.kind === "ask" && <AskItWell p={day.ai} date={day.date} onDone={onDone} />}
  </>;
}
