// Sol, the audio-guide coach. Hint-only: it never decides correctness and never gives the answer.
// Correctness lives in each exhibit's answer key. Hints, follow-ups and the banned-answer list
// come from today's puzzle (src/lib/daily.ts), so they change with the puzzle.
import { buildDay, type GalleryId, type Levels } from "./daily";
import { isNewGame, makeGame } from "./games";
import { api } from "./api";

export type ExhibitId = GalleryId | "lab";

export type SolRequest = {
  exhibit: ExhibitId;
  mode: "hint" | "followup";
  hintLevel: number; // 1, 2, 3 ...
  situation: string; // short, non-personal description of what is on screen
  childText?: string; // what the child wrote, for follow-up questions
  date?: string; // YYYY-MM-DD of the puzzle
  level?: number; // the child's level in this exhibit's skill
  game?: string; // which game is on screen (rooms rotate through several)
  seed?: string; // the puzzle seed for the newer games
};

const LAB_HINT = "Pick the door you're curious about. Tomorrow you can try the other one.";
const LAB_FOLLOW = "What made you pick that door?";

export function coachMaterial(req: Pick<SolRequest, "exhibit" | "date" | "level" | "game" | "seed">) {
  const game = typeof req.game === "string" ? req.game.slice(0, 20) : undefined;
  if (game && isNewGame(game) && typeof req.seed === "string") return makeGame(game, req.seed.slice(0, 60), req.level ?? 3);
  if (req.exhibit === "lab" || !req.date || !/^\d{4}-\d{2}-\d{2}$/.test(req.date)) {
    return { hints: [LAB_HINT], followup: LAB_FOLLOW, forbid: [] as string[], brief: "" };
  }
  const l = Math.min(5, Math.max(1, Math.round(req.level ?? 3)));
  const levels: Levels = { solve: l, estimate: l, number: l, logic: l, space: l, memory: l, attention: l, world: l, ai: l, money: l, data: l, fair: l, build: l, fake: l, challenge: l, science: l };
  return buildDay(req.date, levels, game ? { [req.exhibit]: game } : {})[req.exhibit];
}

export function scripted(req: SolRequest): string {
  const c = coachMaterial(req);
  if (req.mode === "followup") return c.followup;
  return c.hints[Math.min(Math.max(req.hintLevel, 1), c.hints.length) - 1];
}

export function breaksRules(req: SolRequest, text: string): boolean {
  if (!text || text.length > 220) return true;
  return coachMaterial(req).forbid.some((src) => new RegExp(src, "i").test(text));
}

export async function askSol(req: SolRequest): Promise<string> {
  try {
    const res = await fetch(api("/api/sol"), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(req) });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { text?: string };
    if (data.text) return data.text;
  } catch {
    // fall through to the scripted line
  }
  return scripted(req);
}

export function readAloud(text: string) {
  try {
    if (localStorage.getItem("littlesolver.voice") === "off") return;
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    // speech is optional
  }
}
