import Link from "next/link";

export default function NotFound() {
  return (
    <main data-tab="game" className="field grid min-h-svh place-content-center gap-5 px-6 text-center">
      <h1 className="display text-5xl">Page not found</h1>
      <p><Link href="/" className="underline underline-offset-4">Go to the front page</Link></p>
    </main>
  );
}
