import type { Metadata } from "next";
import { Studio } from "@/components/studio/Studio";
import { getReleases } from "@/lib/releases";

export const metadata: Metadata = {
  title: "Studio",
  description: "Build a release page for a song or short film. Live preview, colors from your artwork, export to the repo.",
};

export default async function StudioPage() {
  return <Studio examples={await getReleases()} />;
}
