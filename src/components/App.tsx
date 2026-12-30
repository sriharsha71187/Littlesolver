"use client";
import { useEffect, useState } from "react";
import { dailyGames } from "@/lib/daily";
import { clearProfile, loadProfile, type Profile } from "@/lib/profile";
import { today } from "@/lib/progress";
import { trackAppOpened } from "@/lib/track";
import Home from "./Home";
import Today from "./Today";
import Welcome from "./Welcome";

export default function App() {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [date, setDate] = useState("");
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfile(loadProfile());
    setDate(today());
    setReady(true);
    trackAppOpened();
  }, []);
  if (!ready) return <main className="app" />;
  if (!profile) return <Welcome onDone={setProfile} />;
  // The day's games are fixed when the app opens, so they don't change under a child playing past midnight.
  const games = dailyGames(date, profile.age);
  if (playing) return <Today profile={profile} date={date} games={games} start={playing} onProfile={setProfile} onHome={() => setPlaying(null)} />;
  return <Home profile={profile} date={date} games={games} onPlay={setPlaying} onReset={() => { clearProfile(); setProfile(null); }} />;
}
