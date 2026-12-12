import type { Metadata } from "next";
import SyncDevices from "@/components/SyncDevices";

export const metadata: Metadata = { title: "Sync devices, LittleSolver" };

export default function SyncPage() {
  return <SyncDevices />;
}
