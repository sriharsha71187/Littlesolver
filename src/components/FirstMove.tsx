"use client";
// The first time a child opens a game that testers found hard to start, the first thing to touch
// pulses with a hand pointing at it. It stops at their first tap, and doesn't come back for that game.
import { useEffect } from "react";
import { FIRST } from "@/lib/howto";

const KEY = "littlesolver.firstmove.v1";
const seen = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } };

export default function FirstMove({ id }: { id: string }) {
  useEffect(() => {
    const sel = FIRST[id];
    if (!sel || seen().includes(id)) return;
    let el: Element | null = null;
    const t = setTimeout(() => {
      const [css, text] = sel.split("|");
      el = [...document.querySelectorAll(`main ${css}`)].find((e) => !text || (e.textContent ?? "").trim().startsWith(text)) ?? null;
      if (!el) return;
      // Buttons in the control bar get a finger pressing down from above (👇). Things to pick in
      // the game itself (cards, options, squares) get a hand pointing up from below (👆).
      el.setAttribute("data-first", el.closest(".deck") && el.getBoundingClientRect().top > 100 ? "down" : "up");
    }, 500);
    const stop = (e: Event) => {
      if (!(e.target as Element)?.closest?.(".stage, .deck")) return;
      el?.removeAttribute("data-first");
      try { localStorage.setItem(KEY, JSON.stringify([...seen().filter((x) => x !== id), id])); } catch { /* private mode */ }
      document.removeEventListener("pointerdown", stop, true);
    };
    document.addEventListener("pointerdown", stop, true);
    return () => { clearTimeout(t); el?.removeAttribute("data-first"); document.removeEventListener("pointerdown", stop, true); };
  }, [id]);
  return null;
}
