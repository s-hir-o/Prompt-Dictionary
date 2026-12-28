import type { Item } from "./data";

/* ---------- choices made inside a prompt, remembered for the next one ---------- */
const ENGINES: Record<string, [shader: string, language: string, code: string]> = {
  "Unreal Engine 5": ["HLSL (or Material Editor nodes)", "C++", "U"],
  "Unity 6": ["HLSL (URP)", "C#", "Y"],
  "Godot 4": ["Godot's shading language", "GDScript", "G"],
  "Three.js": ["GLSL", "TypeScript", "T"],
  "a custom OpenGL engine": ["GLSL", "C++", "C"],
  "a custom Vulkan engine": ["GLSL", "C++", "C"],
};
const DATABASES: Record<string, string> = { PostgreSQL: "P", MySQL: "M", SQLite: "L", "SQL Server": "S", MongoDB: "O" };
/* names used as keys in an entry's "native" notes */
const SIMULATORS: Record<string, string> = { LTspice: "lt", ngspice: "ng", PSpice: "ps", Simscape: "sm" };
const BOARD_TOOLS: Record<string, string> = { KiCad: "ki", "Altium Designer": "al", "Cadence OrCAD X and Allegro X": "cd", "EasyEDA Pro": "ez" };
const DRAFTING: Record<string, string> = { AutoCAD: "cad", BricsCAD: "bc", Revit: "rv", Archicad: "ac", "SketchUp LayOut": "lo" };
const MODELLING: Record<string, string> = { Revit: "rv", Archicad: "ac", "Rhino with Grasshopper": "rh", SketchUp: "sk", "Blender with Bonsai": "bl" };
const each = (i: 0 | 1) => [...new Set(Object.values(ENGINES).map((e) => e[i]))];

export const CHOICES = {
  E: { label: "Game engine", options: Object.keys(ENGINES) },
  S: { label: "Shader language", options: each(0) },
  G: { label: "Programming language", options: each(1) },
  P: { label: "Runs on", options: ["a mid-range PC", "a current console", "a handheld console", "a mid-range phone", "a standalone VR headset", "a web browser"] },
  F: { label: "Frame rate", options: ["30 fps (33.3 ms per frame)", "60 fps (16.7 ms per frame)", "90 fps (11.1 ms per frame)", "120 fps (8.3 ms per frame)"] },
  D: { label: "Database", options: Object.keys(DATABASES) },
  U: { label: "Front end", options: ["React with Tailwind", "Vue", "Svelte", "Angular", "plain HTML and CSS", "Flutter"] },
  A: { label: "Back end", options: ["Node.js with TypeScript", "Python with FastAPI", "Go", "Java with Spring Boot", "C# with ASP.NET Core", "Rust with Axum"] },
  C: { label: "Circuit simulator", options: Object.keys(SIMULATORS) },
  B: { label: "Board design tool", options: Object.keys(BOARD_TOOLS) },
  Q: { label: "Build quality", options: ["IPC Class 1 (simple consumer goods)", "IPC Class 2 (everyday electronics)", "IPC Class 3 (high reliability)"] },
  T: { label: "Drawing tool", options: Object.keys(DRAFTING) },
  M: { label: "3D modelling tool", options: Object.keys(MODELLING) },
  L: { label: "Drawing standard", options: ["ISO 128 (millimetres)", "the US National CAD Standard (feet and inches)", "IS 962 (India, millimetres)", "AS 1100 (Australia, millimetres)"] },
  N: { label: "Building code", options: ["the International Building Code (IBC)", "the UK Building Regulations", "the National Building Construction Standards of India (NBCS 2026)", "the National Construction Code of Australia (NCC)", "the National Building Code of Canada (NBC)"] },
} as const satisfies Record<string, { label: string; options: readonly string[] }>;
export type Key = keyof typeof CHOICES;
export type Stack = Record<Key, string>;

export const DEFAULT_STACK: Stack = {
  E: "Unreal Engine 5",
  S: ENGINES["Unreal Engine 5"][0],
  G: "C++",
  P: "a mid-range PC",
  F: "60 fps (16.7 ms per frame)",
  D: "PostgreSQL",
  U: "React with Tailwind",
  A: "Node.js with TypeScript",
  C: "LTspice",
  B: "KiCad",
  Q: "IPC Class 2 (everyday electronics)",
  T: "AutoCAD",
  M: "Revit",
  L: "ISO 128 (millimetres)",
  N: "the International Building Code (IBC)",
};
/* picking an engine also picks the languages it uses */
export const choose = (s: Stack, k: Key, v: string): Stack =>
  k === "E" ? { ...s, E: v, S: ENGINES[v][0], G: ENGINES[v][1] } : { ...s, [k]: v };

/* ---------- how much to ask for ---------- */
export type Style = "learn" | "build" | "ship";
export const STYLES: Record<Style, { name: string; hint: string }> = {
  learn: { name: "Teach me first", hint: "Explains the idea, then builds it." },
  build: { name: "Standard", hint: "Just the prompt." },
  ship: { name: "Production ready", hint: "Also asks for limits, failure cases and tests." },
};
const LEARN =
  "Teach me this first. Explain the idea in plain words, work through one small example, and tell me the mistake beginners make. Then ask me three questions to check that I understood, and wait for my answers before building the full thing.";
const SHIP = {
  game: "Treat this as production work for {P} at {F}. State your assumptions, the time and memory budget, what happens when it fails, and how quality settings scale it down. Give the implementation, then the tests or profiler captures that prove it works. Mark anything that depends on the engine version so I can check it.",
  app: "Treat this as production work. State your assumptions, the expected load, the security risks and the failure cases. Give the implementation, then the tests, the monitoring to add and the rollback plan. Mark anything that depends on a library version so I can check it.",
  ee: "Treat this as production work, built to {Q}. State your assumptions, the worst-case tolerances and temperatures, and what happens when a part fails open or short. Show each calculation with units, then the simulation or bench measurement that proves it. Mark every value I must check in a datasheet or standard, and anything a qualified engineer must approve.",
  arch: "Treat this as work that will be issued to a builder, drawn to {L} and designed under {N}. State your assumptions, units and tolerances, and what must be measured on site. Give the result, then a checklist that proves the plans, sections, schedules and 3D model agree. Mark every code rule I must look up, and anything a licensed architect or engineer must approve.",
  any: "Treat this as work a team will rely on. State your assumptions, show the evidence for each claim, list what you could not check, and finish with a short checklist I can use to judge the result.",
};

/* ---------- building the text ---------- */
export type Extra = "shortcut" | "studio" | "pitfall" | "native";
export interface Added {
  words: string[];
  use: Extra[];
}
export const NONE: Added = { words: [], use: [] };
export interface Settings {
  stack: Stack;
  style: Style;
  edits: Record<string, string>;
}
export type Part =
  | { t: "text"; s: string }
  | { t: "pick"; k: Key }
  | { t: "blank"; key: string; def: string };

/* which choice decides the "Built into" note */
export const nativeKey = (i: Item): Key => {
  if (i.topic === "databases") return "D";
  if (i.kind === "ee") return i.topic === "circuit-analysis" ? "C" : "B";
  if (i.kind === "arch") return i.native && "cad" in i.native ? "T" : "M";
  return "E";
};
const CODES: Partial<Record<Key, Record<string, string>>> = { D: DATABASES, C: SIMULATORS, B: BOARD_TOOLS, T: DRAFTING, M: MODELLING };
const codeOf = (k: Key, v: string) => CODES[k]?.[v] ?? ENGINES[v][2];
export const nativeOf = (i: Item, s: Stack) => i.native?.[codeOf(nativeKey(i), s[nativeKey(i)])];
export const nativeOptions = (i: Item, s: Stack) => {
  const k = nativeKey(i);
  return CHOICES[k].options.filter((o) => o === s[k] || i.native?.[codeOf(k, o)]);
};
export const stop = (s: string) => (/[.?!"]$/.test(s) ? s : s + ".");
const fillIn = (s: string, stack: Stack) => s.replace(/\{([A-Z])\}/g, (_, k: Key) => stack[k] ?? "");

const splitPicks = (s: string): Part[] =>
  s.split(/(\{[A-Z]\})/).filter(Boolean).map((p) => (/^\{[A-Z]\}$/.test(p) ? { t: "pick", k: p[1] as Key } : { t: "text", s: p }));

export function parts(i: Item, stack: Stack): Part[] {
  const code = DATABASES[stack.D];
  const variant = i.alt?.[code] ? code : "";
  const out: Part[] = [];
  let n = 0;
  for (const p of (variant ? i.alt![variant]! : i.prompt).split(/(\[[^\]]+\])/)) {
    if (!p) continue;
    if (p[0] === "[") out.push({ t: "blank", key: `${i.term}|${variant}|${n++}`, def: fillIn(p.slice(1, -1), stack) });
    else out.push(...splitPicks(p));
  }
  return out;
}
export const tailParts = (i: Item, style: Style): Part[] =>
  style === "build" ? [] : style === "learn" ? [{ t: "text", s: LEARN }] : splitPicks(SHIP[i.kind]);

export function extras(i: Item, stack: Stack, a: Added): string[] {
  const out: string[] = [];
  const n = nativeOf(i, stack);
  if (a.words.length) out.push(`Make sure you cover: ${a.words.join(", ")}.`);
  if (a.use.includes("native") && n) out.push(`Start from what ${stack[nativeKey(i)]} already offers: ${stop(n)}`);
  const tips = (["shortcut", "studio"] as const).filter((k) => a.use.includes(k)).map((k) => i[k]);
  if (tips.length) out.push(`Use this approach where it fits: ${tips.join(" ")}`);
  if (a.use.includes("pitfall")) out.push(`Avoid this mistake: ${i.pitfall}`);
  return out;
}
const join = (p: Part[], s: Settings) =>
  p.map((x) => (x.t === "text" ? x.s : x.t === "pick" ? s.stack[x.k] : (s.edits[x.key] ?? x.def))).join("");

export function promptText(i: Item, s: Settings, a: Added = NONE, withTail = true) {
  const tail = withTail ? join(tailParts(i, s.style), s) : "";
  return [join(parts(i, s.stack), s), ...extras(i, s.stack, a), tail].filter(Boolean).join("\n\n").trim();
}
export function combined(list: { item: Item; added: Added }[], s: Settings) {
  if (list.length === 1) return promptText(list[0].item, s, list[0].added);
  const tails = [...new Set(list.map((x) => join(tailParts(x.item, s.style), s)))].filter(Boolean);
  const names = list.map((x) => x.item.term).join(", ");
  const body = list.map((x, n) => `${n + 1}. ${x.item.term}\n${promptText(x.item, s, x.added, false)}`).join("\n\n");
  return `Help me build one piece of work that uses all of these together: ${names}.\n\n${body}\n\nFirst explain how these parts depend on each other and the best order to build them. Then do them one at a time, and tell me how to test each before moving on.${tails.length ? "\n\n" + tails.join("\n\n") : ""}`;
}
