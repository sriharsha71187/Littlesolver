"use client";
// A small grown-up check in front of settings that change what the app shares (Google Play Families).
import { useState } from "react";

const PASSED = "littlesolver.grownup";
export function passedGate() {
  try { return sessionStorage.getItem(PASSED) === "1"; } catch { return false; }
}

export default function GrownUpGate({ onPass }: { onPass: () => void }) {
  const [q] = useState(() => {
    const a = 6 + Math.floor(Math.random() * 7), b = 6 + Math.floor(Math.random() * 7);
    return { a, b };
  });
  const [v, setV] = useState("");
  const [wrong, setWrong] = useState(false);
  function check(e: React.FormEvent) {
    e.preventDefault();
    if (Number(v) === q.a * q.b) {
      try { sessionStorage.setItem(PASSED, "1"); } catch { /* optional */ }
      onPass();
    } else { setWrong(true); setV(""); }
  }
  return (
    <section className="set gate">
      <h3>For grown-ups</h3>
      <p>This page changes which devices share your child&apos;s progress. To carry on, answer:</p>
      <form onSubmit={check} className="acct-form">
        <label htmlFor="gate">What is {q.a} × {q.b}?</label>
        <input id="gate" inputMode="numeric" pattern="[0-9]*" autoComplete="off" value={v} onChange={(e) => { setV(e.target.value.replace(/\D/g, "").slice(0, 3)); setWrong(false); }} />
        {wrong && <p className="fine" role="alert" style={{ color: "var(--warn)" }}>Not quite. Ask a grown-up to help.</p>}
        <button className="go" disabled={!v}>Continue</button>
      </form>
    </section>
  );
}
