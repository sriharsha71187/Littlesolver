import { breaksRules, coachMaterial, scripted, type ExhibitId, type SolRequest } from "@/lib/sol";
import { preflight, withCors } from "@/lib/cors";

const EXHIBITS: ExhibitId[] = ["solve", "warm", "core", "logic", "space", "memory", "attention", "world", "ai", "money", "data", "fair", "build", "fake", "challenge", "lab"];

const SYSTEM = `You are Sol, the friendly guide in LittleSolver, a hands-on puzzle app for children aged 7 to 14.
Rules you must always follow:
- Reply with ONE short sentence, at most 20 words, plain words a 9 year old reads easily.
- Never give the answer, a number that is the answer, or say whether the child is right or wrong. The game checks answers, not you.
- Give a nudge or ask one question that helps the child think the next step for themselves.
- Never ask for or mention personal information (names, age, school, location, family).
- No emoji, no exclamation marks, no praise words like "amazing".
- If the child's text is off-topic or unsafe, gently steer back to the game.`;

const fallback = (req: SolRequest) => scripted(req);

async function handle(request: Request) {
  let req: SolRequest;
  try {
    req = (await request.json()) as SolRequest;
  } catch {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  if (!EXHIBITS.includes(req.exhibit) || (req.mode !== "hint" && req.mode !== "followup")) {
    return Response.json({ error: "bad request" }, { status: 400 });
  }
  req.hintLevel = Math.min(5, Math.max(1, Number(req.hintLevel) || 1));
  const situation = String(req.situation ?? "").slice(0, 400);
  const childText = String(req.childText ?? "").slice(0, 300);
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return Response.json({ text: fallback(req), source: "scripted" });

  const user =
    req.mode === "hint"
      ? `Game: ${coachMaterial(req).brief} What is on screen: ${situation}. The child pressed the guide button for clue number ${req.hintLevel}. Give the next small nudge, a little more specific than the last.`
      : `Game: ${coachMaterial(req).brief} What is on screen: ${situation}. The child wrote: "${childText}". Ask one follow-up question about their idea.`;

  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "X-Title": "LittleSolver",
      },
      body: JSON.stringify({
        model: process.env.OPENROUTER_MODEL || "anthropic/claude-haiku-5.5",
        max_tokens: 80,
        temperature: 0.4,
        // Children's data: only route to providers that do not store or train on prompts.
        provider: { data_collection: "deny" },
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`openrouter ${res.status}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const text = (data.choices?.[0]?.message?.content ?? "").trim();
    if (breaksRules(req, text)) return Response.json({ text: fallback(req), source: "scripted" });
    return Response.json({ text, source: "model" });
  } catch {
    return Response.json({ text: fallback(req), source: "scripted" });
  }
}

export const POST = withCors(handle);
export const OPTIONS = preflight;
