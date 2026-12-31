import { expect, type Page } from "@playwright/test";

export const DONE = /^(Back to games|Next game|All done)$/;
export const PROFILE = { name: "Tester", badge: "rocket", since: "2026-12-01", age: 9, levels: { solve: 3, estimate: 3, number: 3, logic: 3, space: 3, memory: 3, attention: 3, world: 3, ai: 2 } };

// Collects uncaught errors and console errors on a page.
export function watch(page: Page) {
  const errs: string[] = [];
  // Firefox reports picture/script downloads the service worker was serving when the test moved to the next page.
  // WebKit reports fetches it cancels when a test switches pages quickly (service worker, page prefetch); not app errors.
  page.on("pageerror", (e) => { if (!/localhost:3100\/\S* due to access control checks/.test(e.message)) errs.push(e.message); });
  page.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource.*(sol|sync)|downloadable font: download failed.*status=2152398850|Image corrupt or truncated|Failed to load ‘\S*\/(exhibits|labs|_next\/static)\/\S*’\. A ServiceWorker intercepted the request and encountered an unexpected error|localhost:3100\/\S* due to access control checks/.test(m.text())) errs.push(m.text()); });
  return errs;
}
export async function withProfile(page: Page, extra: Record<string, unknown> = {}) {
  await page.goto("/play");
  await page.evaluate(([p, e]) => {
    localStorage.setItem("littlesolver.profile.v1", JSON.stringify(p));
    for (const [k, v] of Object.entries(e as Record<string, unknown>)) localStorage.setItem(k, JSON.stringify(v));
  }, [PROFILE, extra] as const);
}
export async function noOverflow(page: Page, where: string) {
  const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(w, `${where}: page is ${w}px wider than the screen`).toBeLessThanOrEqual(1);
}
export const finishButton = (page: Page) => page.locator(".deck button.go").filter({ hasText: DONE });

// Generic player: keeps interacting until the game shows its finish button. Returns steps, or -1.
export const reacted = { value: false };
export async function monkey(page: Page, max = 120, seed = 1): Promise<number> {
  let s = seed;
  const start = await page.locator("main").innerHTML();
  reacted.value = false;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < max; i++) {
    if (!reacted.value && (await page.locator("main").innerHTML()) !== start) reacted.value = true;
    if (await finishButton(page).count()) return i;
    const ranges = page.locator("main input[type=range]:visible");
    if (await ranges.count()) await ranges.first().fill(String(Math.floor(rnd() * 100))).catch(() => {});
    const inputs = page.locator("main input:not([type=checkbox]):not([type=range]):visible");
    for (let k = 0; k < (await inputs.count()); k++) {
      const el = inputs.nth(k);
      if (!(await el.inputValue().catch(() => "x"))) await el.fill(String(1 + Math.floor(rnd() * 12))).catch(() => {});
    }
    const go = page.locator(".deck button:not([disabled]):visible").filter({ hasNotText: /^(Hint|Another hint|Skip this one)$/ });
    const n = await go.count();
    const clickables = page.locator(".stage button:not([disabled]):visible, .stage [role=button]:visible, .stage .nline:visible, .stage .field:visible, .stage svg:visible");
    const c = await clickables.count();
    const r = rnd();
    try {
      if (c > 1 && r > 0.85) {
        const a = await clickables.nth(Math.floor(rnd() * c)).boundingBox(), b = await clickables.nth(Math.floor(rnd() * c)).boundingBox();
        if (a && b && Math.min(a.y, b.y) > 90) { await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 6 }); await page.mouse.up(); }
      } else if (c && (r < 0.55 || !n)) {
        const el = clickables.nth(Math.floor(rnd() * c));
        await el.scrollIntoViewIfNeeded({ timeout: 1000 }).catch(() => {});
        const box = await el.boundingBox();
        // A game scrolls under the header: a random point there would hit Skip or Home, not the game.
        const under = (await page.locator(".band").first().boundingBox())?.height ?? 0;
        const x = box ? box.x + box.width * (0.1 + 0.8 * rnd()) : 0, y = box ? box.y + box.height * (0.1 + 0.8 * rnd()) : 0;
        if (box && y > under) await page.mouse.click(x, y);
      } else if (n) await go.nth(Math.floor(rnd() * n)).click({ timeout: 1500 });
    } catch { /* element moved; try again */ }
    await page.waitForTimeout(r < 0.2 ? 450 : 100);
  }
  const skip = page.getByRole("button", { name: "Skip this one" });
  if (await skip.count()) { await skip.first().click().catch(() => {}); if (await finishButton(page).count()) return max; }
  return -1;
}

const line = (page: Page) => page.locator(".placard p").last().innerText();
const nums = (t: string) => (t.match(/\d+(?::\d+)?/g) ?? []);
async function press(page: Page, label: string, times: number) { for (let i = 0; i < times; i++) await page.getByRole("button", { name: `More ${label}`, exact: true }).click(); }

// Deterministic solvers for the six problem-solving games, read straight from the screen.
export const SOLVERS: Record<string, (page: Page) => Promise<void>> = {
  // Robot route: shortest path by breadth-first search over the grid on screen.
  async route(page) {
    const cells = page.locator(".rcell");
    const n = await cells.count(), size = Math.round(Math.sqrt(n));
    const alts = await cells.evaluateAll((els) => els.map((e) => Array.from(e.querySelectorAll("img")).map((i) => i.getAttribute("alt")).join(",")));
    const start = alts.findIndex((a) => a.includes("robot")), goal = alts.findIndex((a) => a.includes("star"));
    const MOVE = [[-1, 0], [0, 1], [1, 0], [0, -1]];
    const prev = new Map<number, [number, number]>([[start, [-1, -1]]]);
    const q = [start];
    while (q.length) {
      const at = q.shift()!;
      if (at === goal) break;
      for (let d = 0; d < 4; d++) {
        const y = Math.floor(at / size) + MOVE[d][0], x = (at % size) + MOVE[d][1], to = y * size + x;
        if (y < 0 || x < 0 || y >= size || x >= size || alts[to].includes("rock") || prev.has(to)) continue;
        prev.set(to, [at, d]); q.push(to);
      }
    }
    const dirs: number[] = [];
    for (let c = goal; c !== start; c = prev.get(c)![0]) dirs.unshift(prev.get(c)![1]);
    const relative = (await page.getByRole("button", { name: "Forward" }).count()) > 0;
    let facing = 1;
    for (const d of dirs) {
      if (relative) {
        const turn = (d - facing + 4) % 4;
        if (turn === 1) await page.getByRole("button", { name: "Turn right" }).click();
        if (turn === 3) await page.getByRole("button", { name: "Turn left" }).click();
        if (turn === 2) { await page.getByRole("button", { name: "Turn right" }).click(); await page.getByRole("button", { name: "Turn right" }).click(); }
        facing = d;
        await page.getByRole("button", { name: "Forward" }).click();
      } else await page.locator(".keys button").nth(d).click();
    }
    await page.getByRole("button", { name: "Run it" }).click();
    await page.getByRole("button", { name: "Done" }).click({ timeout: 20000 });
  },
  async recipe(page) {
    const head = await page.locator(".rc-h").innerText();
    const [serves, cook] = nums(head).map(Number);
    const rows = page.locator(".rc-row");
    for (let k = 0; k < (await rows.count()); k++) {
      const amt = Number(await rows.nth(k).locator("span").nth(1).innerText().then((t) => t.match(/\d+/)![0]));
      await rows.nth(k).locator("input").fill(String((amt * cook) / serves));
    }
    await page.getByRole("button", { name: "Check the recipe" }).click();
  },
  async party(page) {
    const [guests, seats] = nums(await line(page)).map(Number);
    await press(page, "tables", Math.ceil(guests / seats) - 1);
    await page.getByRole("button", { name: "Check", exact: true }).click();
    const t = await line(page);
    const pack = Number(t.match(/packs of (\d+)/)![1]), per = Number(t.match(/needs (\d+)/)![1]);
    await press(page, "packs", Math.ceil((guests * per) / pack) - 1);
    await page.getByRole("button", { name: "Check", exact: true }).click();
  },
  async save(page) {
    const t = await line(page);
    const price = Number(t.match(/costs \$(\d+)/)![1]), have = Number(t.match(/have \$(\d+)/)![1]), per = Number(t.match(/get \$(\d+)/)![1]);
    await press(page, "weeks", Math.ceil((price - have) / per) - 1);
    await page.getByRole("button", { name: /^Check \d+ week/ }).click();
    const per2 = Number((await line(page)).match(/save \$(\d+) a week/)![1]);
    await press(page, "weeks", Math.ceil((price - have) / per2) - 1);
    await page.getByRole("button", { name: /^Check \d+ week/ }).click();
    await page.getByRole("button", { name: "Yes, worth it" }).click();
  },
  async bus(page) {
    const t = await line(page);
    const ride = Number(t.match(/takes (\d+) minutes/)![1]);
    const [h, m] = t.match(/by (\d+):(\d+)/)!.slice(1).map(Number);
    const deadline = h * 60 + m;
    const times = await page.locator(".tt-grid button").allInnerTexts();
    const mins = times.map((x) => { const [a, b] = x.split(":").map(Number); return a * 60 + b; });
    const best = mins.filter((x) => x + ride <= deadline).pop()!;
    await page.locator(".tt-grid button").nth(mins.indexOf(best)).click();
    await page.getByRole("button", { name: "Take this bus" }).click();
    const walk = Number((await line(page)).match(/takes (\d+) minutes to walk/)![1]);
    await press(page, "leaving time", (30 - walk) / 5);
    await page.getByRole("button", { name: /^Leave at/ }).click();
  },
  async fence(page) {
    const t = await line(page);
    const fence = Number(t.match(/have (\d+) m/)![1]), need = Number(t.match(/at least (\d+) squares/)![1]);
    let best: [number, number] | null = null;
    for (let w = 1; w < fence / 2 && !best; w++) for (let h = 1; w + h <= fence / 2; h++) if (w * h >= need) { best = [w, h]; break; }
    await press(page, "width", best![0] - 1);
    await press(page, "length", best![1] - 1);
    await page.getByRole("button", { name: "Build the fence" }).click();
  },
  async picnic(page) {
    const t = await line(page);
    const kids = Number(t.match(/for (\d+) kids/)![1]);
    const rows = page.locator(".shoplist li");
    const items: { name: string; price: number; feeds: number; kind: string }[] = [];
    for (let k = 0; k < (await rows.count()); k++) {
      const name = await rows.nth(k).locator("b").innerText();
      const meta = await rows.nth(k).locator("span").first().innerText();
      const price = Number(meta.match(/\$(\d+)/)![1]), feeds = Number(meta.match(/feeds (\d+)/)![1]);
      const kind = meta.includes("treat") ? "treat" : /Lemonade|Water/.test(name) ? "drink" : "food";
      items.push({ name, price, feeds, kind });
    }
    for (const kind of ["food", "drink"]) {
      const c = items.filter((i) => i.kind === kind).map((i) => ({ i, n: Math.ceil(kids / i.feeds) })).sort((a, b) => a.n * a.i.price - b.n * b.i.price)[0];
      await press(page, c.i.name, c.n);
    }
    await page.getByRole("button", { name: "Pack the basket" }).click();
  },
};

// The bottom control panel must fit on screen: the app itself doesn't scroll.
export async function deckOnScreen(page: Page, where: string) {
  const deck = page.locator(".deck").first();
  // Give a slow browser time to render the controls; pages without a control panel (the home screen) skip the check.
  await deck.waitFor({ state: "attached", timeout: 5000 }).catch(() => {});
  if (!(await deck.count())) return;
  // On short phones the controls scroll with the page: they must be reachable, not pinned.
  await deck.evaluate((el) => el.scrollIntoView({ block: "end" }));
  const box = await deck.boundingBox();
  if (!box) return;
  const vh = page.viewportSize()!.height;
  expect(box.y + box.height, `${where}: bottom controls are cut off`).toBeLessThanOrEqual(vh + 1);
}

// Text that a person can't fully read: cut off by a box that hides overflow, pushed above the top of a
// scroll area (so it can never be scrolled to), off the side of the screen, or drawn on top of other text.
export async function textProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const vw = document.documentElement.clientWidth;
    type Item = { el: Element; text: string; rects: DOMRect[] };
    const items: Item[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const label = (el: Element) => (el.className && typeof el.className === "string" ? `${el.tagName.toLowerCase()}.${el.className.split(" ")[0]}` : el.tagName.toLowerCase());
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = (n.textContent || "").trim();
      if (!text) continue;
      const el = n.parentElement;
      if (!el || el.closest("script,style,noscript,[aria-hidden='true'],option")) continue;
      if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      // glyph boxes of tall display fonts reach past their line; measure the line itself
      const lh = parseFloat(getComputedStyle(el).lineHeight);
      const rects = [...r.getClientRects()].filter((x) => x.width > 1 && x.height > 1)
        .map((x) => (lh && lh < x.height ? new DOMRect(x.x, x.y + (x.height - lh) / 2, x.width, lh) : x));
      if (rects.length) items.push({ el, text: text.slice(0, 40), rects });
    }
    for (const it of items) {
      // start at the text's own element: a visually hidden label (1px box, overflow hidden) is skipped there
      let a: Element | null = it.el; let flagged = false;
      for (; a && !flagged && a !== document.documentElement; a = a.parentElement) {
        const s = getComputedStyle(a);
        if (s.overflowX === "visible" && s.overflowY === "visible") continue;
        const b = a.getBoundingClientRect();
        if (b.width <= 2 || b.height <= 2) { flagged = true; break; } // visually hidden helper text
        const top = b.top + a.clientTop, left = b.left + a.clientLeft, bottom = top + a.clientHeight, right = left + a.clientWidth;
        const scrollY = /auto|scroll/.test(s.overflowY), scrollX = /auto|scroll/.test(s.overflowX);
        for (const r of it.rects) {
          // above the first scroll position: can never be reached
          if (r.top < top - a.scrollTop - 2 && s.overflowY !== "visible") { out.push(`"${it.text}" sits above the top of ${label(a)} and can't be scrolled to`); flagged = true; break; }
          if (!scrollY && s.overflowY !== "visible" && r.bottom > bottom + 2 && r.top < bottom) { out.push(`"${it.text}" is cut off at the bottom by ${label(a)}`); flagged = true; break; }
          if (!scrollY && s.overflowY !== "visible" && r.top >= bottom) { out.push(`"${it.text}" is hidden below ${label(a)}`); flagged = true; break; }
          if (!scrollX && s.overflowX !== "visible" && (r.right > right + 2 || r.left < left - 2)) { out.push(`"${it.text}" is cut off at the side by ${label(a)}`); flagged = true; break; }
        }
        if (scrollY || scrollX) break; // beyond here the scroll area can bring it into view
      }
      if (flagged) continue;
      for (const r of it.rects) if (r.right > vw + 2 || r.left < -2) { out.push(`"${it.text}" runs off the side of the screen`); break; }
    }
    // what is actually painted: each box cut to every ancestor that hides or scrolls its overflow
    for (const it of items) {
      for (let a = it.el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
        const s = getComputedStyle(a);
        if (s.overflowX === "visible" && s.overflowY === "visible") continue;
        const b = a.getBoundingClientRect();
        it.rects = it.rects.map((r) => {
          const l = Math.max(r.left, b.left), t = Math.max(r.top, b.top), rr = Math.min(r.right, b.right), bb = Math.min(r.bottom, b.bottom);
          return new DOMRect(l, t, Math.max(0, rr - l), Math.max(0, bb - t));
        }).filter((r) => r.width > 1 && r.height > 1);
      }
    }
    // text drawn over other text, or under a picture
    const fixedish = (el: Element) => { for (let e: Element | null = el; e; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === "fixed" || p === "sticky") return true; } return false; };
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const A = items[i], B = items[j];
      if (A.el === B.el || A.el.contains(B.el) || B.el.contains(A.el)) continue;
      if (fixedish(A.el) !== fixedish(B.el)) continue; // a sticky bar over scrolled content is expected
      let hit = false;
      for (const p of A.rects) { for (const q of B.rects) {
        const w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
        if (w > 3 && h > Math.min(p.height, q.height) * 0.35) { hit = true; break; }
      } if (hit) break; }
      if (hit) out.push(`"${A.text}" overlaps "${B.text}"`);
    }
    const pics = [...document.querySelectorAll("img, svg.obj, .mini-jar")].filter((e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
    for (const pic of pics) {
      let q = pic.getBoundingClientRect();
      for (let a = pic.parentElement; a && a !== document.documentElement; a = a.parentElement) {
        const s = getComputedStyle(a); if (s.overflowX === "visible" && s.overflowY === "visible") continue;
        const b = a.getBoundingClientRect(); const l = Math.max(q.left, b.left), t = Math.max(q.top, b.top);
        q = new DOMRect(l, t, Math.max(0, Math.min(q.right, b.right) - l), Math.max(0, Math.min(q.bottom, b.bottom) - t));
      }
      if (q.width < 8 || q.height < 8) continue;
      for (const it of items) {
        if (pic.contains(it.el) || it.el.contains(pic) || fixedish(pic) !== fixedish(it.el)) continue;
        // a picture in the same small label (icon beside its word) sits next to text, not on it
        const hit = it.rects.some((p) => {
          const l = Math.max(p.left, q.left), t = Math.max(p.top, q.top), w = Math.min(p.right, q.right) - l, h = Math.min(p.bottom, q.bottom) - t;
          if (!(w > 4 && h > p.height * 0.35)) return false;
          // a label badge drawn on top of its picture is fine; only text underneath the picture counts
          const top = document.elementFromPoint(l + w / 2, t + h / 2);
          return !!top && (top === pic || pic.contains(top));
        });
        if (hit) out.push(`"${it.text}" is covered by a picture (${(pic.getAttribute("src") || pic.className.toString()).split("/").pop()})`);
      }
    }
    return [...new Set(out)];
  });
}
export async function textFits(page: Page, where: string) {
  await page.evaluate(() => document.fonts.ready);
  const p = await textProblems(page);
  expect(p, `${where}: text can't be read`).toEqual([]);
}

// On wide screens the page content sits in the same column as the header: cards must not run past the
// header's left and right edges, and the content block's outer edges must line up with them.
export async function alignedWithHeader(page: Page, where: string) {
  const r = await page.evaluate(() => {
    const head = document.querySelector(".desk-h, .lobby-h, .band, .s-nav .wrap, .s-nav");
    if (!head) return { skip: true, out: [] as string[] };
    const hb = head.getBoundingClientRect(), hs = getComputedStyle(head);
    const L = hb.left + parseFloat(hs.paddingLeft), R = hb.right - parseFloat(hs.paddingRight);
    const blocks = [...document.querySelectorAll("main .card, main .room, main .ticket, main .sk-area, main .arc, main section")]
      .filter((e) => e.checkVisibility() && e.getBoundingClientRect().width > 40 && !head.contains(e))
      .map((e) => ({ e, b: e.getBoundingClientRect() }));
    const out: string[] = [];
    const name = (e: Element) => `${e.tagName.toLowerCase()}.${(e.className || "").toString().split(" ")[0]}`;
    for (const { e, b } of blocks) {
      if (b.left < L - 2) out.push(`${name(e)} starts ${Math.round(L - b.left)}px left of the header's edge`);
      if (b.right > R + 2) out.push(`${name(e)} runs ${Math.round(b.right - R)}px past the header's right edge`);
    }
    if (blocks.length) {
      const minL = Math.min(...blocks.map((x) => x.b.left)), maxR = Math.max(...blocks.map((x) => x.b.right));
      if (Math.abs(minL - L) > 2) out.push(`content starts at ${Math.round(minL)}px but the header text starts at ${Math.round(L)}px`);
      if (Math.abs(maxR - R) > 2 && maxR - minL > (R - L) * 0.6) out.push(`content ends at ${Math.round(maxR)}px but the header ends at ${Math.round(R)}px`);
    }
    return { skip: false, out: [...new Set(out)] };
  });
  expect(r.out, `${where}: out of line with the header`).toEqual([]);
}
