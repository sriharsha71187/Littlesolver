import type { Metadata } from "next";
import Science from "@/components/Science";

export const metadata: Metadata = { title: "Science labs, Figurd" };

export default function SciencePage() {
  return <Science />;
}
