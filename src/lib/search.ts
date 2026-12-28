import { ITEMS, type Item } from "./data";
import { AKA } from "./aka";

/* American and British spellings, accents and punctuation all come out the same */
const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/is(e|es|ed|er|ers|ing|ation|ations)\b/g, "iz$1").replace(/yse\b/g, "yze")
    .replace(/(col|behavi|neighb|flav|fav|arm|hum|hon)our/g, "$1or").replace(/grey/g, "gray")
    .replace(/(cent|met|fib|theat)re\b/g, "$1er").replace(/artefact/g, "artifact")
    .replace(/ll(ing|ed|er)\b/g, "l$1").replace(/defence/g, "defense").replace(/licence/g, "license")
    .replace(/[^a-z0-9+#%.]+/g, " ").trim();

const INDEX = ITEMS.map((item) => ({
  item,
  fields: [
    [norm(item.term), 100],
    [norm(AKA[item.term] ?? ""), 96],
    [norm(item.words.join(" ")), 40],
    [norm(item.meaning), 26],
    [norm(item.topicName), 18],
    [norm([item.prompt, item.shortcut, item.studio, item.pitfall, ...Object.values(item.native ?? {})].join(" ")), 8],
  ] as [string, number][],
}));
const VOCAB = [...new Set(INDEX.flatMap((e) => e.fields.slice(0, 4).flatMap(([t]) => t.split(" "))))].filter((w) => w.length > 3);
const SKIP = new Set("a an the of for to in on and or how do does i is it my me we with make making create build use using need want can what why best way good please help add get".split(" "));

function rank(words: string[]): Item[] {
  const out: [number, Item][] = [];
  for (const { item, fields } of INDEX) {
    let sum = 0;
    let ok = true;
    for (const w of words) {
      const one = w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w;
      let best = 0;
      for (const [t, p] of fields) {
        const text = ` ${t} `;
        if (one !== w && text.includes(` ${one} `)) best = Math.max(best, p * 0.95);
        if (` ${t}`.includes(` ${w}`)) best = Math.max(best, p * (text.includes(` ${w} `) ? 1 : w.length < 4 ? 0.6 : 0.8));
        else if (w.length > 3 && t.includes(w)) best = Math.max(best, p * 0.45);
      }
      if (!best) { ok = false; break; }
      sum += best;
    }
    if (!ok) continue;
    const all = words.join(" ");
    const title = fields[0][0];
    if (title === all) sum += 200;
    else if (`${title} `.startsWith(`${all} `)) sum += 60;
    out.push([sum / words.length, item]);
  }
  return out.sort((a, b) => b[0] - a[0] || a[1].term.length - b[1].term.length).map((x) => x[1]);
}

function distance(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return 9;
  let prev = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + Number(a[i - 1] !== b[j - 1]));
    prev = cur;
  }
  return prev[b.length];
}

export interface Result {
  list: Item[];
  as?: string; // the spelling we searched for instead
  loose?: boolean; // nothing matched every word, so these are only close
}
export function search(q: string): Result {
  let words = norm(q).split(" ").filter(Boolean);
  const keep = words.filter((w) => !SKIP.has(w));
  if (keep.length) words = keep;
  if (!words.length) return { list: [] };
  let list = rank(words);
  if (list.length) return { list };
  const fixed = words.map((w) => {
    if (w.length < 4 || VOCAB.some((v) => v.startsWith(w))) return w;
    let best = w;
    let gap = w.length > 6 ? 3 : 2;
    for (const v of VOCAB) {
      const d = distance(w, v, 2);
      if (d < gap) { gap = d; best = v; }
    }
    return best;
  });
  if (fixed.join() !== words.join()) {
    list = rank(fixed);
    if (list.length) return { list, as: fixed.join(" ") };
  }
  const near = new Set(fixed.flatMap((w) => rank([w]).slice(0, 8)));
  return { list: [...near].slice(0, 16), loose: near.size > 0 };
}

/* The entries closest to a whole question. Every word is optional, and rare words count for more. */
export function closest(question: string, n: number): Item[] {
  const score = new Map<Item, number>();
  for (const w of new Set(norm(question).split(" "))) {
    if (w.length < 2 || SKIP.has(w)) continue;
    const one = w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w;
    const hits: [Item, number][] = [];
    for (const { item, fields } of INDEX) {
      const best = Math.max(0, ...fields.slice(0, 5).map(([t, p]) => (` ${t}`.includes(` ${one}`) ? p : 0)));
      if (best) hits.push([item, best]);
    }
    for (const [item, p] of hits) score.set(item, (score.get(item) ?? 0) + p * Math.log(1 + INDEX.length / hits.length));
  }
  return [...score].sort((a, b) => b[1] - a[1]).slice(0, n).map(([i]) => i);
}
