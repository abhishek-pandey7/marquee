import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { releaseSchema, type Release } from "./schema";

const DIR = path.join(process.cwd(), "content", "releases");

async function load(): Promise<Release[]> {
  const files = (await readdir(DIR)).filter((f) => f.endsWith(".json"));
  const releases = await Promise.all(
    files.map(async (file) => {
      const raw = JSON.parse(await readFile(path.join(DIR, file), "utf8"));
      const parsed = releaseSchema.safeParse(raw);
      if (!parsed.success) {
        // Fail the build with a message a non-developer can act on.
        const issues = parsed.error.issues.map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`).join("\n");
        throw new Error(`content/releases/${file} is not a valid release:\n${issues}`);
      }
      if (`${parsed.data.slug}.json` !== file) {
        throw new Error(`content/releases/${file}: slug "${parsed.data.slug}" must match the file name`);
      }
      return parsed.data;
    }),
  );
  return releases.sort((a, b) => Date.parse(b.releaseDate) - Date.parse(a.releaseDate));
}

export async function getReleases(): Promise<Release[]> {
  "use cache";
  return load();
}

export async function getRelease(slug: string): Promise<Release | undefined> {
  "use cache";
  return (await load()).find((r) => r.slug === slug);
}
