import type { Metadata } from "next";
import { FrameView } from "@/components/studio/FrameView";

export const metadata: Metadata = {
  title: "Preview frame",
  robots: { index: false, follow: false },
};

export default function StudioFramePage() {
  return <FrameView />;
}
