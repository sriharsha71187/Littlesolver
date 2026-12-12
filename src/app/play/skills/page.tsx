import type { Metadata } from "next";
import Skills from "@/components/Skills";

export const metadata: Metadata = { title: "My skills, LittleSolver" };

export default function SkillsPage() {
  return <Skills />;
}
