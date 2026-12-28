import { expect, it } from "vitest";
import { ITEMS } from "@/lib/data";
import { CHOICES, DEFAULT_STACK, choose, combined, nativeKey, nativeOf, promptText, type Key, type Settings, type Style } from "@/lib/prompt";

const at = (o: Partial<Settings> = {}): Settings => ({ stack: DEFAULT_STACK, style: "build", edits: {}, ...o });

it("fills every prompt for every choice and style", () => {
  for (const i of ITEMS)
    for (const style of ["learn", "build", "ship"] as Style[])
      for (const k of Object.keys(CHOICES) as Key[])
        for (const v of CHOICES[k].options) {
          const t = promptText(i, at({ stack: choose(DEFAULT_STACK, k, v), style }), { words: [i.words[0]], use: ["shortcut", "pitfall", "native"] });
          if (/undefined|\{[A-Z]\}|\[object/.test(t)) throw Error(`${i.term} / ${v}: ${t}`);
        }
});
it("uses the right wording for each database", () => {
  const index = ITEMS.find((i) => i.term === "Index")!;
  const text = (v: string) => promptText(index, at({ stack: choose(DEFAULT_STACK, "D", v) }));
  expect(text("PostgreSQL")).toContain("LIMIT 20");
  expect(text("SQL Server")).toContain("TOP (20)");
  expect(text("MongoDB")).not.toContain("SELECT");
});
it("names the tool you chose, and what it already offers", () => {
  const of = (term: string, k: Key, v: string, style: Style = "build") =>
    promptText(ITEMS.find((i) => i.term === term)!, at({ stack: choose(DEFAULT_STACK, k, v), style }), { words: [], use: ["native"] });
  expect(of("Feedback stability", "C", "PSpice")).toContain("Start from what PSpice already offers");
  expect(of("Design rule check", "B", "Altium Designer")).toMatch(/Altium Designer already offers: the PCB Rules/);
  expect(of("Floor plan", "T", "Archicad")).toMatch(/Archicad already offers: Stories/);
  expect(of("Clash detection", "M", "Blender with Bonsai")).toContain("IfcClash");
  expect(of("Bill of materials", "Q", "IPC Class 3 (high reliability)", "ship")).toContain("built to IPC Class 3");
  expect(of("Floor plan", "N", "the UK Building Regulations", "ship")).toContain("under the UK Building Regulations");
});
it("every native note belongs to a tool people can choose", () => {
  for (const i of ITEMS.filter((x) => x.kind === "ee" || x.kind === "arch"))
    if (i.native) expect(CHOICES[nativeKey(i)].options.filter((v) => nativeOf(i, choose(DEFAULT_STACK, nativeKey(i), v))), i.term).toHaveLength(Object.keys(i.native).length);
});
it("an engine brings its languages, and edits replace the example", () => {
  const brief = ITEMS.find((i) => i.term === "Clear brief")!;
  const t = promptText(brief, at({ stack: choose(DEFAULT_STACK, "E", "Godot 4"), edits: { "Clear brief||0": "a chess clock" } }));
  expect(t).toMatch(/^I want a chess clock\./);
  expect(t).toContain("GDScript");
});
it("joins several terms into one prompt", () => {
  const t = combined(ITEMS.slice(0, 2).map((item) => ({ item, added: { words: [], use: [] } })), at({ style: "ship" }));
  expect(t).toContain("1. Clear brief");
  expect(t.match(/Treat this as work a team/g)).toHaveLength(1);
});
