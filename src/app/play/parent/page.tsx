import type { Metadata } from "next";
import VisitorLog from "@/components/VisitorLog";

export const metadata: Metadata = { title: "Visitor log, LittleSolver" };

export default function ParentPage() {
  return <VisitorLog />;
}
