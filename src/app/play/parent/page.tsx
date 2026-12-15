import type { Metadata } from "next";
import VisitorLog from "@/components/VisitorLog";

export const metadata: Metadata = { title: "For grown-ups, Figurd" };

export default function ParentPage() {
  return <VisitorLog />;
}
