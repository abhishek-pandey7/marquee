import type { MetadataRoute } from "next";
import { getReleases } from "@/lib/releases";
import { siteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const releases = await getReleases();
  return [
    { url: siteUrl, changeFrequency: "weekly", priority: 1 },
    ...releases.map((r) => ({ url: `${siteUrl}/${r.slug}`, lastModified: r.releaseDate, priority: 0.8 })),
    { url: `${siteUrl}/studio`, priority: 0.5 },
  ];
}
