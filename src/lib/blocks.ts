/* The small part of Markdown that answers use. Everything else stays plain text. */
export type Block =
  | { t: "p" | "head" | "code"; s: string }
  | { t: "list"; from?: number; items: string[] };

const FENCE = /^\s*```/;
const HEAD = /^\s*#{1,6}\s+/;
const ITEM = /^\s*(?:[-*•]|(\d+)[.)])\s+/;

export function blocks(text: string): Block[] {
  const out: Block[] = [];
  const lines = text.replace(/\r/g, "").split("\n");
  let gap = true; // a blank line came before this one
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const last = out.at(-1);
    if (FENCE.test(line)) {
      const pad = line.match(/^\s*/)![0].length;
      const code: string[] = [];
      while (++i < lines.length && !FENCE.test(lines[i])) code.push(lines[i].slice(0, pad).trim() ? lines[i] : lines[i].slice(pad));
      out.push({ t: "code", s: code.join("\n") });
      gap = true;
      continue;
    }
    if (!line.trim()) {
      gap = true;
      continue;
    }
    const item = ITEM.exec(line);
    if (HEAD.test(line)) out.push({ t: "head", s: line.replace(HEAD, "") });
    else if (item) {
      const s = line.slice(item[0].length);
      const from = item[1] ? Number(item[1]) : undefined;
      if (last?.t === "list" && (last.from === undefined) === (from === undefined)) last.items.push(s);
      else out.push({ t: "list", from, items: [s] });
    } else if (last?.t === "list" && (!gap || /^\s{2,}/.test(line))) last.items[last.items.length - 1] += " " + line.trim();
    else if (last?.t === "p" && !gap) last.s += "\n" + line;
    else out.push({ t: "p", s: line });
    gap = false;
  }
  return out;
}

export type Span = { t: "text" | "bold" | "code"; s: string };
export const spans = (s: string): Span[] =>
  s.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/).filter(Boolean).map((p) =>
    p.length > 2 && p[0] === "`" && p.endsWith("`") ? { t: "code", s: p.slice(1, -1) }
    : p.length > 4 && p.startsWith("**") && p.endsWith("**") ? { t: "bold", s: p.slice(2, -2) }
    : { t: "text", s: p });
