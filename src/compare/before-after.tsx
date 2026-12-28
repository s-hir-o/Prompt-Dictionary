import { Section } from "@/components/section";
import { PAIRS, TERMS } from "./data";
import { Examples } from "./examples";

/* Real-game pictures for one term. Renders nothing if there are none.
   Runs on the server, so a page is sent only the pairs it shows. */
export function BeforeAfter({ term, i }: { term: string; i?: number }) {
  const entry = TERMS[term];
  if (!entry) return null;
  /* `related` pairs come from a close relative, so the page says so */
  const close = entry.pairs.every((p) => p.related);
  const pairs = entry.pairs.map(({ id, related }) => {
    const pair = PAIRS[id];
    return { id, ...pair, setting: related && !close ? `${pair.setting} (close match)` : pair.setting };
  });
  const hint = [close && "A close match, not the exact technique.", entry.note].filter(Boolean).join(" ");
  return (
    <Section title="Before and after" hint={hint || undefined} i={i}>
      <Examples key={term} pairs={pairs} />
    </Section>
  );
}
