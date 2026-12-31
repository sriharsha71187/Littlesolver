"use client";
// One real game on the website's home page: guess the marbles, then see the trick for getting close.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Jar } from "./exhibits";

const COUNT = 112; // the jar stacks 10 in a row, so the sixth row is marbles 51 to 60 (lit up in home.css)

export default function TryJar() {
  const [guess, setGuess] = useState(40);
  const [locked, setLocked] = useState(false);
  const slider = useRef<HTMLInputElement>(null);
  // On a slow connection the slider can be moved before React takes over the page: keep that guess.
  useEffect(() => { if (slider.current) setGuess(Number(slider.current.value)); }, []);
  const off = Math.abs(guess - COUNT);
  return (
    <section className="s-sec try" aria-label="Try a game">
      <div className="s-wrap try-in">
        <div className="try-copy">
          <h2>How many marbles are in the jar?</h2>
          <p className="s-lede">Don&apos;t count them all. Make a guess and lock it in, and we&apos;ll show you the trick.</p>
        </div>
        <div className={`try-card ${locked ? "locked" : ""}`}>
          <Jar count={COUNT} palette={0} seed="site-hero" />
          {locked ? (
            <div className="try-play" role="status">
              <h3>{COUNT} marbles</h3>
              <p>{off === 0 ? "You got it exactly." : `You said ${guess}. ${off <= 11 ? "So close." : off <= 28 ? "Not far off." : "Jars are tricky."}`} The trick is to count one row, then count the rows. There are 10 in a row and a bit over 11 rows.</p>
              <Link href="/play" className="s-btn">Play today&apos;s games</Link>
              <button type="button" className="try-again" onClick={() => setLocked(false)}>Guess again</button>
            </div>
          ) : (
            <div className="try-play">
              <label htmlFor="try-guess">Your guess <output htmlFor="try-guess">{guess}</output></label>
              <input ref={slider} id="try-guess" type="range" min={10} max={250} value={guess} onChange={(e) => setGuess(Number(e.target.value))} />
              <button type="button" className="go" onClick={() => setLocked(true)}>Lock it in</button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
