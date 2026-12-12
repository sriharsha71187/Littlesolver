"use client";
import { useEffect, useState } from "react";
import { clearProfile, loadProfile, type Profile } from "@/lib/profile";
import Home from "./Home";
import Visit from "./Visit";
import Welcome from "./Welcome";

export default function App() {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [inVisit, setInVisit] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfile(loadProfile());
    setReady(true);
  }, []);
  if (!ready) return <main className="app" />;
  if (!profile) return <Welcome onDone={setProfile} />;
  if (inVisit) return <Visit profile={profile} onProfile={setProfile} onHome={() => setInVisit(false)} />;
  return <Home profile={profile} onEnter={() => setInVisit(true)} onReset={() => { clearProfile(); setProfile(null); }} />;
}
