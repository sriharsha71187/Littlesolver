import type { Metadata } from "next";
import FreePlay from "@/components/FreePlay";

export const metadata: Metadata = { title: "Play any game, LittleSolver" };

export default function GamesPage() {
  return <FreePlay />;
}
