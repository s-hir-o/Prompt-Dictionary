import glossary from "@/content/glossary.json";
import { BY_TERM, ITEMS, TOPICS, hrefOf, inTab, type Item, type Tab } from "./data";

/* what the popup shows: title, meaning, and a page to open when there is one */
export type Note = [title: string, meaning: string, href?: string];
export type Notes = Record<string, Note>;
interface Found {
  note: Note;
  quiet: boolean; // an everyday word: explained when chosen, never underlined in a sentence
  caps: boolean; // an abbreviation: only matches in capitals, so "sat" is not "SAT"
}

/* other ways the entries' own names appear in a sentence */
const ALSO: Record<string, string[]> = {
  "Linear interpolation (lerp)": ["linear interpolation", "lerp"],
  "Slerp and nlerp": ["slerp", "nlerp"],
  "Smoothstep and smootherstep": ["smoothstep", "smootherstep"],
  "Signed distance field (SDF)": ["signed distance field", "SDF"],
  "Fractal Brownian motion (fBm)": ["fractal Brownian motion", "fBm"],
  "Entity component system (ECS)": ["entity component system", "ECS"],
  "Level of detail (LOD)": ["level of detail", "LOD"],
  "Draw call batching": ["batching draw calls"],
  "Ray marching": ["ray march"],
  "Beer-Lambert law": ["Beer-Lambert"],
  "Phase function (Henyey-Greenstein)": ["phase function", "Henyey-Greenstein"],
  "Ray and path tracing": ["ray tracing", "path tracing"],
  "Perlin and simplex noise": ["Perlin noise", "simplex noise", "Perlin", "simplex"],
  "Worley noise": ["Worley"],
  "Normal (Gaussian) distribution": ["normal distribution", "Gaussian distribution"],
  "Shadow mapping": ["shadow map"],
  "Normal mapping": ["normal map"],
  "Dot and cross product": ["dot product", "cross product"],
  "Temporal anti-aliasing": ["TAA"],
  "Exposure and bloom": ["bloom"],
  "N+1 query problem": ["N+1"],
  "Retry and circuit breaker": ["circuit breaker"],
  "Event-driven and outbox": ["outbox"],
  Caching: ["cache"],
  "Meshlets and mesh shaders": ["meshlet", "mesh shader"],
  "Boids and steering": ["boids"],
  "Object pooling": ["object pool"],
  "Deferred and forward+ rendering": ["deferred rendering"],
  "PBR metallic-roughness": ["PBR"],
  "BRDF (Cook-Torrance GGX)": ["BRDF", "Cook-Torrance"],
  "CI/CD and containers": ["CI/CD"],
  "Frame pacing and 1% lows": ["frame pacing", "1% low"],
  "Connection pooling": ["connection pool"],
  "Partitioning and sharding": ["partitioning", "sharding"],
  "Full-text and vector search": ["full-text search", "vector search"],
  "Transactions and isolation": ["isolation level"],
  "Shader stutter and pipeline states": ["shader stutter"],
  "Texture streaming and mipmaps": ["texture streaming"],
  "Weighted random and pity": ["pity"],
  "Raycasts and shape casts": ["shape cast"],
  "Topology and edge flow": ["edge flow"],
  "Bézier curve": ["bezier curve"],
  "Catmull-Rom spline": ["Catmull-Rom"],
  "Wave function collapse": ["WFC"],
  "Global illumination": ["GI"],
  "Ohm's law and power": ["Ohm's law"],
  "Kirchhoff's laws": ["Kirchhoff's current and voltage laws", "Kirchhoff"],
  "Nodal and mesh analysis": ["nodal analysis", "mesh analysis"],
  "Thevenin and Norton equivalents": ["Thevenin", "Norton equivalent"],
  "RC and RL transients": ["transient"],
  "AC analysis with phasors": ["phasor"],
  "Decoupling capacitors": ["decoupling"],
  "Layer stackup": ["stackup"],
  "Design rule check": ["DRC"],
  "Design for manufacture": ["DFM"],
  "Bill of materials": ["BOM"],
  "Differential pair routing": ["differential pair"],
  "Fabrication outputs": ["Gerber"],
  "Building information model (BIM)": ["BIM", "building information model"],
  "Reflected ceiling plan": ["RCP"],
  "IFC exchange": ["IFC"],
  "Door and window schedule": ["door schedule", "window schedule"],
  "Quantity take-off": ["take-off"],
  "Scan to BIM": ["scan-to-BIM"],
  "Early-Z and depth prepass": ["early-Z"],
  "Potentially visible set": ["potentially visible sets"],
  "Virtual shadow maps": ["virtual shadow map"],
  "Lightmaps and baked probes": ["lightmap"],
  "Blocked arrays (AoSoA)": ["AoSoA"],
  "TLSF allocator": ["TLSF"],
  "GJK and EPA": ["GJK", "EPA"],
  "Separating axis theorem": ["separating axis test", "separating axis"],
  "Reversed-Z depth": ["reversed-Z", "reversed depth"],
};
const QUIET_TERMS = new Set(["Fractal", "Perception", "Reflections", "Decals", "Onboarding", "Form design", "Core loop", "Clear brief", "Plan first", "Interview me", "Game feel", "Follow", "Dimensioning"]);

const key = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’]/g, "'").replace(/\s+/g, " ").trim();
const isCaps = (s: string) => /[A-Z].*[A-Z]/.test(s) && !/[a-z]{3}/.test(s);
const kindOf = new Map(TOPICS.map((t) => [t.name, t.kind]));

function add(m: Map<string, Found>, group: string, replace: boolean) {
  for (const [k, meaning] of Object.entries((glossary as unknown as Record<string, Record<string, string>>)[group] ?? {})) {
    const quiet = k[0] === "~";
    const names = k.replace(/^~/, "").split("|");
    for (const n of names) if (replace || !m.has(key(n))) m.set(key(n), { note: [names[0], meaning], quiet, caps: isCaps(n) });
  }
}

const memo = new Map<string, Map<string, Found>>();
/* Every word we can explain. The page's own topic wins, then its tab, then the rest. */
export function allNotes(tab: Tab, topic = "", everywhere = false) {
  const id = [tab, topic, everywhere].join();
  const hit = memo.get(id);
  if (hit) return hit;
  const m = new Map<string, Found>();
  add(m, topic, true);
  for (const t of TOPICS) if (inTab(t.kind, tab)) add(m, t.name, false);
  add(m, "Shared", false);
  if (everywhere) for (const t of TOPICS) if (!inTab(kindOf.get(t.name)!, tab)) add(m, t.name, false);
  for (const i of ITEMS) {
    if (!everywhere && !inTab(i.kind, tab)) continue;
    const f = { note: [i.term, i.meaning, hrefOf(i, tab)] as Note, quiet: i.kind === "any" || QUIET_TERMS.has(i.term) };
    for (const n of [i.term, ...(ALSO[i.term] ?? [])]) {
      const old = m.get(key(n));
      /* the other tab's entries never replace this tab's meaning */
      if (!old || inTab(i.kind, tab)) m.set(key(n), { ...f, caps: isCaps(n) });
    }
  }
  memo.set(id, m);
  return m;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const single = (s: string) => [s, s.replace(/ies$/, "y"), s.replace(/es$/, ""), s.replace(/s$/, "")];
export function lookup(m: Map<string, Found>, s: string): Found | undefined {
  for (const k of single(key(s))) if (m.has(k)) return m.get(k);
}

const patterns = new Map<Map<string, Found>, RegExp>();
/* Finds the words worth explaining in some text. Keys are exactly as written in the text. */
export function notesFor(texts: (string | undefined)[], tab: Tab, topic: string, self?: Item): Notes {
  const m = allNotes(tab, topic);
  let re = patterns.get(m);
  if (!re) {
    const names = [...m].filter(([k, f]) => !f.quiet && k.length > 1).map(([k]) => escape(k)).sort((a, b) => b.length - a.length);
    re = new RegExp(`(?<![\\w-])(?:${names.join("|")})(?:e?s)?(?![\\w-])`, "gi");
    patterns.set(m, re);
  }
  const mine = new Set(self ? [self.term, ...(ALSO[self.term] ?? [])].map(key) : []);
  const out: Notes = {};
  for (const t of texts)
    for (const [w] of (t ?? "").matchAll(re)) {
      const f = lookup(m, w);
      if (!f || (f.caps && !isCaps(w)) || single(key(w)).some((k) => mine.has(k)) || f.note[0] === self?.term) continue;
      out[w] = f.note;
    }
  return out;
}
export const noteOf = (word: string, tab: Tab, topic: string): Note | undefined => lookup(allNotes(tab, topic), word)?.note;

/* What to show for text the reader selected: an exact match, or the longest known word inside it. */
export function explain(selected: string, tab: Tab, topicSlug: string): Note | undefined {
  const m = allNotes(tab, TOPICS.find((t) => t.slug === topicSlug)?.name, true);
  const s = selected.replace(/^[\s"'“”.,;:!?()[\]]+|[\s"'“”.,;:!?()[\]]+$/g, "");
  if (!s) return;
  const exact = lookup(m, s);
  if (exact) return exact.note;
  const w = key(s).split(" ");
  for (let n = w.length - 1; n > 0; n--)
    for (let i = 0; i + n <= w.length; i++) {
      const f = lookup(m, w.slice(i, i + n).join(" ").replace(/[.,;:!?()]/g, ""));
      if (f && !f.quiet) return f.note;
    }
}
export const termNote = (term: string, tab: Tab): Note => {
  const i = BY_TERM.get(term)!;
  return [i.term, i.meaning, hrefOf(i, tab)];
};
