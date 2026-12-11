// Sol, the audio-guide coach. Hint-only: it never decides correctness and never gives the answer.
// Correctness lives in the exhibits' answer keys (see src/lib/exhibits.ts).

export type ExhibitId = "warm" | "shares" | "melt" | "ai" | "lab";

export type SolRequest = {
  exhibit: ExhibitId;
  mode: "hint" | "followup";
  hintLevel: number; // 1, 2, 3 ...
  situation: string; // short, non-personal description of what is on screen
  childText?: string; // what the child wrote, for follow-up questions
};

// Scripted lines: used when no OpenRouter key is set, when the model call fails,
// or when a model reply breaks a rule (for example, it states the answer).
export const SCRIPTED_HINTS: Record<ExhibitId, string[]> = {
  warm: ["Try counting just one row.", "How many rows tall is the jar?", "Rows times marbles in a row gets you close."],
  shares: [
    "What would make 3 pizzas easier to share?",
    "Each press gives every plate one slice. Keep going.",
    "It stopped with slices left. Why can't it give one more round?",
  ],
  melt: ["Think about where ice melts fastest at home.", "What does salt do to icy roads in winter?"],
  ai: ["Read each label. Does it match the food?", "Look closely at the one that is a different colour."],
  lab: ["Pick the door you're curious about. Tomorrow the other one is open too."],
};

export const SCRIPTED_FOLLOWUPS: Record<ExhibitId, string> = {
  warm: "How could you check your guess without counting every marble?",
  shares: "Good idea. Harder one: could all 5 friends get an equal bit of the leftover slices?",
  melt: "Where else have you seen salt used on ice?",
  ai: "Why do you think more examples helped the sorter?",
  lab: "What made you pick that door?",
};

// Words the coach must never say for a given exhibit, because they give the answer away.
export const FORBIDDEN: Record<ExhibitId, RegExp[]> = {
  warm: [/\b87\b/, /eighty[- ]seven/i],
  shares: [/\b4 (slices )?each\b/i, /four (slices )?each/i, /\b4 left\b/i, /four left/i],
  melt: [/sun (melts|wins|is) first/i],
  ai: [],
  lab: [],
};

export function scriptedHint(exhibit: ExhibitId, level: number): string {
  const lines = SCRIPTED_HINTS[exhibit];
  return lines[Math.min(Math.max(level, 1), lines.length) - 1];
}

export function breaksRules(exhibit: ExhibitId, text: string): boolean {
  if (!text || text.length > 220) return true;
  return FORBIDDEN[exhibit].some((re) => re.test(text));
}

export async function askSol(req: SolRequest): Promise<string> {
  try {
    const res = await fetch("/api/sol", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { text?: string };
    if (data.text) return data.text;
  } catch {
    // fall through to the scripted line
  }
  return req.mode === "followup" ? SCRIPTED_FOLLOWUPS[req.exhibit] : scriptedHint(req.exhibit, req.hintLevel);
}

export function readAloud(text: string) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    // speech is optional
  }
}
