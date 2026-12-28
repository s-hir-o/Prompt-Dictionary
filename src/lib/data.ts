import c01 from "@/content/01-prompt-craft.json";
import c02 from "@/content/02-game-optimisation.json";
import c03 from "@/content/03-procedural-generation.json";
import c04 from "@/content/04-interpolation-and-motion.json";
import c05 from "@/content/05-physics-and-game-maths.json";
import c06 from "@/content/06-gameplay-and-engine.json";
import c07 from "@/content/07-game-ai-and-level-design.json";
import c08 from "@/content/08-3d-models.json";
import c09 from "@/content/09-pbr-and-shaders.json";
import c10 from "@/content/10-light-and-volumetrics.json";
import c11 from "@/content/11-effects-and-audio.json";
import c12 from "@/content/12-randomness-and-placement.json";
import c13 from "@/content/13-fractals-and-terrain.json";
import c14 from "@/content/14-databases.json";
import c15 from "@/content/15-front-end-design.json";
import c16 from "@/content/16-back-end-design.json";
import c17 from "@/content/17-circuit-analysis.json";
import c18 from "@/content/18-pcb-design.json";
import c19 from "@/content/19-electronics-production.json";
import c20 from "@/content/20-2d-drawings.json";
import c21 from "@/content/21-3d-building-models.json";
import c22 from "@/content/22-drawing-automation.json";
import c23 from "@/content/23-gpu-optimisation.json";
import c24 from "@/content/24-cpu-and-memory-optimisation.json";
import c25 from "@/content/25-streaming-and-scaling.json";
import mixed from "@/content/mixed-up.json";
import { TABS, TAB_KEYS, isTab, type Kind, type Tab } from "./tabs";

export { TABS, TAB_KEYS, isTab, type Kind, type Tab };
export type Codes = Partial<Record<string, string>>;

export interface Item {
  term: string;
  meaning: string;
  words: string[];
  prompt: string;
  shortcut: string;
  studio: string;
  pitfall: string;
  formula?: string;
  native?: Codes;
  alt?: Codes;
  lab?: string;
  see?: string[];
  slug: string;
  topic: string;
  topicName: string;
  kind: Kind;
}
export interface Topic {
  name: string;
  slug: string;
  note: string;
  kind: Kind;
  items: Item[];
}

export const slugify = (t: string) =>
  t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/* in the order the topics are shown */
const raw = [c01, c02, c23, c24, c25, c03, c04, c05, c06, c07, c08, c09, c10, c11, c12, c13, c14, c15, c16, c17, c18, c19, c20, c21, c22];

export const TOPICS: Topic[] = raw.map((c) => {
  const slug = slugify(c.name);
  const kind = c.kind as Kind;
  const items = (c.items as unknown as Item[]).map((i) => ({
    ...i,
    slug: slugify(i.term),
    topic: slug,
    topicName: c.name,
    kind,
  }));
  return { name: c.name, slug, note: c.note, kind, items };
});
export const ITEMS: Item[] = TOPICS.flatMap((t) => t.items);
export const BY_SLUG = new Map(ITEMS.map((i) => [i.slug, i]));
export const BY_TERM = new Map(ITEMS.map((i) => [i.term, i]));

export const inTab = (kind: Kind, tab: Tab) => kind === "any" || kind === TABS[tab].kind;
/* shared topics come last, after the ones that belong to the tab */
export const topicsOf = (tab: Tab) =>
  TOPICS.filter((t) => inTab(t.kind, tab)).sort((a, b) => Number(a.kind === "any") - Number(b.kind === "any"));
export const topicOf = (tab: Tab, slug: string) => topicsOf(tab).find((t) => t.slug === slug);
export const homeOf = (i: Item, tab: Tab): Tab => (i.kind === "any" ? tab : TAB_KEYS.find((t) => TABS[t].kind === i.kind)!);
export const hrefOf = (i: Item, tab: Tab) => `/${homeOf(i, tab)}/${i.topic}/${i.slug}`;

const SDE_PAIRS = ["Partitioning or sharding?", "Authentication or authorisation?", "Cache or index?"];
export const pairsOf = (tab: Tab) =>
  (mixed as { q: string; a: string; tab?: string }[]).filter((m) => (m.tab ?? (SDE_PAIRS.includes(m.q) ? "sde" : "game")) === tab);
