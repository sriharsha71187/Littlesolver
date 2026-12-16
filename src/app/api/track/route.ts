// Usage counts from the Android app, passed on to Vercel Web Analytics (the website sends its own
// straight from the browser). The app has no server of its own, so it posts events here.
// Every event is checked against a fixed list: a known name, known property names, and values that
// can only be game ids, small numbers or fixed words. Anything else is dropped, so no free text,
// nickname, badge, family code or device ID can get through. Cookies are never passed on.
import { track } from "@vercel/analytics/server";
import { clean } from "@/lib/track-check";
import { preflight, withCors } from "@/lib/cors";

// Send to the site's own production address, so Vercel's deployment protection on the
// per-deployment URL can't swallow the events.
if (!process.env.VERCEL_WEB_ANALYTICS_ENDPOINT && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
  process.env.VERCEL_WEB_ANALYTICS_ENDPOINT = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}/_vercel/insights/event`;
}

async function handle(request: Request) {
  const text = await request.text();
  if (text.length > 500) return new Response(null, { status: 413 });
  let event;
  try { event = clean(JSON.parse(text)); } catch { event = null; }
  if (!event) return new Response(null, { status: 400 });
  // Only the browser name passes on (for an Android/version breakdown). The phone's network address
  // and cookies are not, so Vercel can't place or tell apart the players: these are plain counts.
  const headers = { "user-agent": request.headers.get("user-agent") ?? "" };
  try { await track(event.name, event.props, { headers }); } catch { /* counting must never fail the app */ }
  return new Response(null, { status: 204 });
}

export const POST = withCors(handle);
export const OPTIONS = preflight;
