"use client";

export default function Failed({ reset }: { reset: () => void }) {
  return (
    <main data-tab="game" className="field grid min-h-svh place-content-center justify-items-center gap-5 px-6 text-center">
      <h1 className="display text-5xl">Something went wrong</h1>
      <button type="button" onClick={reset} className="min-h-11 underline underline-offset-4">Try again</button>
    </main>
  );
}
