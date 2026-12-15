import type { Metadata } from "next";
import VisitorLog from "@/components/VisitorLog";

export const metadata: Metadata = { title: "For grown-ups, LittleSolver" };

export default function ParentPage() {
  return <VisitorLog />;
}
