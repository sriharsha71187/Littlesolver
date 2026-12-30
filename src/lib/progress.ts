// Local-only progress. Nothing leaves the device (COPPA: collect as little as possible).
import { changed } from "./storage";
export type DayLog = {
  date: string; // YYYY-MM-DD, local time
  warmGuess?: number;
  warmOff?: number;
  sharesNoClue?: boolean;
  lab?: "melt" | "world" | "ai";
  aiCaught?: boolean; // retired game, kept so old logs still read
  aiKind?: string; // which AI game was played
  solveKind?: string; // which real-world problem was solved
  solveGood?: boolean;
  aiGood?: boolean;
  worldGood?: boolean;
  coreKind?: "shares" | "balance" | "rules";
  clues?: number;
  games?: string[]; // games for the day finished today, by game id, in the order played
  solved?: string[]; // which of those were solved
  skipped?: string[]; // games for the day the child skipped and hasn't finished since
  played?: ("solve" | "warm" | "core" | "logic" | "space" | "memory" | "attention" | "world" | "ai" | "money" | "data" | "fair" | "build" | "fake" | "challenge")[]; // older logs: rooms finished in the museum days
  logicGood?: boolean;
  spaceGood?: boolean;
  memoryGood?: boolean;
  attentionGood?: boolean;
  moneyGood?: boolean; dataGood?: boolean; fairGood?: boolean; buildGood?: boolean; fakeGood?: boolean; challengeGood?: boolean;
  complete?: boolean; // all of the games for the day are done or skipped, with at least one done
  explained: number; // games where the child gave a reason
  idea?: string;
};

const KEY = "littlesolver.log.v1";

export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function loadLog(): DayLog[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as DayLog[]) : [];
  } catch {
    return [];
  }
}

export function saveDay(day: DayLog) {
  try {
    const log = loadLog().filter((d) => d.date !== day.date);
    log.push(day);
    localStorage.setItem(KEY, JSON.stringify(log.slice(-120)));
    changed();
  } catch {
    // storage may be unavailable; the games still work
  }
}

// Which day of play this is for the child: days played before today, plus one.
export function dayCount(): number {
  const log = loadLog();
  const t = today();
  return log.filter((d) => d.date !== t).length + 1;
}
