import type { Note, Notes } from "@/lib/notes";

/* attributes the popup reads; works on any element */
export const noteProps = (n?: Note) => (n ? { "data-note": n[0], "data-meaning": n[1], "data-href": n[2] } : {});

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* Plain text with its unfamiliar words marked. Each word is marked once. */
export function Marked({ text, notes }: { text: string; notes: Notes }) {
  const names = Object.keys(notes).filter((k) => text.includes(k)).sort((a, b) => b.length - a.length);
  if (!names.length) return text;
  const seen = new Set<string>();
  return text.split(new RegExp(`(?<![\\w-])(${names.map(escape).join("|")})(?![\\w-])`)).map((s, i) => {
    const n = i % 2 ? notes[s] : undefined;
    if (!n || seen.has(n[0])) return s;
    seen.add(n[0]);
    return (
      <span key={i} className="word" role="button" tabIndex={0} {...noteProps(n)}>
        {s}
      </span>
    );
  });
}
