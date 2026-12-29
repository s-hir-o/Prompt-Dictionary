import { describe, expect, it } from "vitest";
import glossary from "@/content/glossary.json";
import { ITEMS, TAB_KEYS, TOPICS, pairsOf, topicsOf } from "@/lib/data";
import { explain, noteOf, notesFor } from "@/lib/notes";
import { search } from "@/lib/search";

const groups = glossary as unknown as Record<string, Record<string, string>>;

describe("meanings", () => {
  it("are short, end properly and belong to a real topic", () => {
    const names = new Set(["Shared", ...TOPICS.map((t) => t.name)]);
    for (const [g, words] of Object.entries(groups)) {
      expect(names.has(g), g).toBe(true);
      for (const [k, m] of Object.entries(words)) {
        expect(m, k).toMatch(/[.?!"]$/);
        expect(m.length, k).toBeLessThanOrEqual(96);
      }
    }
  });
  it("cover every word in the deeper optimisation topics", () => {
    const deep = topicsOf("game").filter((t) => ["GPU optimisation", "CPU and memory optimisation", "Streaming and scaling"].includes(t.name));
    expect(deep).toHaveLength(3);
    for (const t of deep) for (const i of t.items) expect(i.words.filter((w) => !noteOf(w, "game", t.name)), i.term).toEqual([]);
  });
  it("use the topic you are reading", () => {
    expect(noteOf("jitter", "sde", "Back-end design")?.[1]).toMatch(/retry/);
    expect(noteOf("jitter", "game", "Interpolation and motion")?.[1]).toMatch(/shaking/);
    expect(noteOf("SSE", "sde", "Back-end design")?.[1]).toMatch(/Server-sent/);
    expect(noteOf("SSE", "game", "Game optimisation")?.[1]).toMatch(/four numbers/);
    expect(noteOf("SAT", "game", "Physics and game maths")?.[1]).toMatch(/Separating axis/);
    expect(noteOf("SAT", "game", "Procedural generation")?.[1]).toMatch(/yes or no/);
  });
  it("explain selected text", () => {
    expect(explain("draw calls", "game", "game-optimisation")?.[0]).toBe("draw call");
    expect(explain("quaternions", "game", "")?.[0]).toBe("Quaternion");
    expect(explain("  slerp, ", "game", "")?.[0]).toBe("Slerp and nlerp");
    expect(explain("a deadlock happened", "sde", "databases")?.[0]).toBe("deadlock");
    expect(explain("deadlock", "game", "")?.[0]).toBe("deadlock");
    expect(explain("query", "sde", "databases")?.[1]).toMatch(/question/);
    expect(explain("instance", "game", "game-optimisation")?.[1]).toMatch(/copy/);
    expect(explain("banana", "game", "")).toBeUndefined();
  });
  it("never mark a term on its own page, and link to pages that exist", () => {
    const pages = new Set(TAB_KEYS.flatMap((tab) => topicsOf(tab).flatMap((t) => t.items.map((i) => `/${tab}/${t.slug}/${i.slug}`))));
    let marked = 0;
    for (const tab of TAB_KEYS)
      for (const t of topicsOf(tab))
        for (const i of t.items) {
          const n = notesFor([i.meaning, i.prompt, i.shortcut, i.studio, i.pitfall], tab, t.name, i);
          marked += Object.keys(n).length;
          for (const [title, , href] of Object.values(n)) {
            expect(title).not.toBe(i.term);
            if (href) expect(pages.has(href), href).toBe(true);
          }
        }
    expect(marked).toBeGreaterThan(600);
  });
});

it("doesn't mistake everyday words for terms", () => {
  const has = (term: string, text: string) => { const i = ITEMS.find((x) => x.term === term)!; const tab = i.kind === "app" ? "sde" : "game"; return Object.keys(notesFor([text], tab, TOPICS.find((t) => t.items.includes(i))!.name, i)); };
  expect(has("Index", "Explain column order. Run EXPLAIN first.")).toEqual(["EXPLAIN"]);
  expect(has("Scope guard", "Fix the double jump for a squad with branching paths.")).toEqual([]);
});

describe("search", () => {
  const first = (q: string) => search(q).list[0]?.term;
  it("forgives spelling, plurals and everyday words", () => {
    expect(first("quaternoin")).toBe("Quaternion");
    expect(first("optimization plan")).toBe("Optimisation plan");
    expect(first("how do i make fog")).toMatch(/fog/i);
    expect(first("password")).toBe("Authentication");
    expect(first("capacitor charging")).toBe("RC and RL transients");
    expect(first("trace width")).toBe("Track width and current");
    expect(first("gerber")).toBe("Fabrication outputs");
    expect(first("floor plan")).toBe("Floor plan");
    expect(first("staircase")).toBe("Stairs and ramps");
    expect(first("directstorage")).toBe("GPU decompression");
    expect(first("z fighting")).toBe("Reversed-Z depth");
    expect(first("false sharing")).toBe("False sharing");
    expect(first("vsm")).toBe("Virtual shadow maps");
    expect(first("frame graph")).toBe("Render graph");
    expect(search("zzzz").list).toHaveLength(0);
  });
});

it("keeps every term and pair", () => {
  expect(ITEMS).toHaveLength(528);
  expect(pairsOf("game")).toHaveLength(22);
  expect(pairsOf("sde")).toHaveLength(3);
  expect(pairsOf("ee")).toHaveLength(6);
  expect(pairsOf("arch")).toHaveLength(6);
});
