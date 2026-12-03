import type { Metadata } from "next";
import { Suspense } from "react";
import { SharedPreview } from "@/components/studio/SharedPreview";

export const metadata: Metadata = {
  title: "Preview",
  robots: { index: false, follow: false },
};

export default function PreviewPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-surface" aria-busy />}>
      <SharedPreview />
    </Suspense>
  );
}
