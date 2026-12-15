import type { Metadata } from "next";
import SyncDevices from "@/components/SyncDevices";

export const metadata: Metadata = { title: "Sync devices, Figurd" };

export default function SyncPage() {
  return <SyncDevices />;
}
