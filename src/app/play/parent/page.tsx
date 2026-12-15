import type { Metadata } from "next";
import VisitorLog from "@/components/VisitorLog";

export const metadata: Metadata = { title: "Visitor log, Figurd" };

export default function ParentPage() {
  return <VisitorLog />;
}
