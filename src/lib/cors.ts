// Lets the bundled phone apps (served from https://localhost on Android, capacitor://localhost on iOS)
// call the site's API routes. Nothing else is opened up.
const APP_ORIGINS = ["https://localhost", "capacitor://localhost"];

function headers(request: Request): Record<string, string> {
  const origin = request.headers.get("origin") ?? "";
  if (!APP_ORIGINS.includes(origin)) return {};
  return { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" };
}

export function withCors(handler: (request: Request) => Promise<Response>) {
  return async (request: Request) => {
    const res = await handler(request);
    for (const [k, v] of Object.entries(headers(request))) res.headers.set(k, v);
    return res;
  };
}

export function preflight(request: Request) {
  return new Response(null, { status: 204, headers: headers(request) });
}
