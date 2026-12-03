import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[1400px] flex-col justify-center gap-6 px-4 md:px-8">
      <h1 className="type-display text-[clamp(4rem,12vw,6rem)]">Not showing</h1>
      <p className="max-w-[44ch] text-lg text-muted">
        Nothing is playing at this address. The release may have moved, or the link lost a few letters on the way.
      </p>
      <p className="flex flex-wrap gap-6 font-semibold">
        <Link href="/" className="underline underline-offset-4">
          See what&rsquo;s showing
        </Link>
        <Link href="/studio" className="underline underline-offset-4">
          Make a release page
        </Link>
      </p>
    </main>
  );
}
