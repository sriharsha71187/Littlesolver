import { expect, test } from "@playwright/test";

// /api/track passes the Android app's usage counts on to Vercel Web Analytics. It must take only
// known events with game ids, small numbers or fixed words, so nothing that could pick out a child
// (nickname, badge, family code, free text, device ID) can ever be passed on.
test.describe("app usage counts", () => {
  test.skip(({ isMobile, browserName }) => isMobile || browserName !== "chromium", "server route, one browser is enough");

  const post = (request: import("@playwright/test").APIRequestContext, data: unknown) =>
    request.post("/api/track", { data, headers: { Origin: "https://localhost" } });

  test("takes the known events", async ({ request }) => {
    for (const data of [
      { name: "App opened", props: {} },
      { name: "Age picked", props: { age: 9 } },
      { name: "Day started", props: { day: 3 } },
      { name: "Day finished", props: { day: 3, games: 5 } },
      { name: "Game started", props: { game: "picnic", level: 2 } },
      { name: "Game finished", props: { game: "picnic", outcome: "solved with hints" } },
      { name: "Shuffle started", props: { room: "all" } },
      { name: "Shuffle stopped", props: { played: 4, solved: 3 } },
    ]) {
      const res = await post(request, data);
      expect(res.status(), data.name).toBe(204);
      expect(res.headers()["access-control-allow-origin"]).toBe("https://localhost");
    }
  });

  test("drops anything that could carry personal details", async ({ request }) => {
    for (const data of [
      { name: "Age picked", props: { age: 9, nickname: "Ria" } },
      { name: "Game started", props: { game: "Ria's family code", level: 2 } },
      { name: "Game finished", props: { game: "picnic", outcome: "anything at all" } },
      { name: "Shuffle started", props: { room: "my-house" } },
      { name: "Day started", props: { day: "3" } },
      { name: "Signed in", props: {} },
      { name: "App opened", props: { device: "abc-123" } },
      "not json",
    ]) expect((await post(request, data)).status(), JSON.stringify(data)).toBe(400);
  });

  test("answers the app's preflight", async ({ request }) => {
    const res = await request.fetch("/api/track", { method: "OPTIONS", headers: { Origin: "https://localhost" } });
    expect(res.status()).toBe(204);
    expect(res.headers()["access-control-allow-origin"]).toBe("https://localhost");
  });
});
