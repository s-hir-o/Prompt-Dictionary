import { DEMOS, demoSlug } from "./demos";
import { TABS, inTab, isTab, pairsOf, topicOf, topicsOf, type Item, type Tab } from "./data";
import { allNotes, lookup, type Notes } from "./notes";
import { closest } from "./search";

/* ---------- what the browser sends ---------- */
export interface Turn {
  q: string;
  a: string;
}
export interface Ask {
  path: string;
  question: string;
  history: Turn[];
  prompt: string; // the prompt on the visitor's page, with their own edits
}
export const MAX_QUESTION = 1000;
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function readAsk(body: unknown): Ask | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const question = text(b.question, MAX_QUESTION + 1);
  if (!question || question.length > MAX_QUESTION) return null;
  const history = (Array.isArray(b.history) ? b.history : [])
    .slice(-4)
    .map((t) => ({ q: text(t?.q, MAX_QUESTION), a: text(t?.a, 1500) }))
    .filter((t) => t.q && t.a);
  return { question, history, path: text(b.path, 200), prompt: text(b.prompt, 4000) };
}

/* ---------- where the visitor is ---------- */
const PLACES = (tab: Tab): Notes => ({
  "Live demos": ["Live demos", "Change a setting and watch what happens.", "/game/demos/interp-follow"],
  "Before and after": ["Before and after", "What each graphics setting changes, shown in real games.", "/compare"],
  "Often confused": ["Often confused", "Two terms that sound alike, and how they differ.", `/${tab}/confused`],
  "Write your own prompt": ["Write your own prompt", "Fill in five parts and copy the result.", `/${tab}/write`],
  Saved: ["Saved", "The entries you saved in this browser.", `/${tab}/saved`],
});

function pageOf(path: string) {
  const [, first = "", second = "", third = ""] = path.split("/");
  const tab: Tab = isTab(first) ? first : "game";
  const topic = topicOf(tab, second);
  const item = topic?.items.find((i) => i.slug === third);
  const demo = second === "demos" ? DEMOS.find((d) => demoSlug(d.id) === third) : undefined;
  const place = Object.values(PLACES(tab)).find((p) => p[2] === `/${first}${second && `/${second}`}`);
  const at = item ? `the entry "${item.term}" in ${topic!.name}`
    : topic ? `the topic ${topic.name}. ${topic.note}`
    : demo ? `the live demo "${demo.name}". ${demo.note}`
    : place ? `the page ${place[0]}. ${place[1]}`
    : `the front page for ${TABS[tab].name}`;
  return { tab, topic, item, at, confused: second === "confused" };
}

/* ---------- the one message Kuro gets ---------- */
/*
  Kuro's API has no system role, so the guide travels with the question.
  Kuro also withholds a whole reply that has a link or loose HTML in it, hence those two rules.
*/
const SUBJECTS = Object.values(TABS).map((t) => t.name).join(", ");
const GUIDE = `You are the help assistant on Prompt dictionary, a website with these sections: ${SUBJECTS}. Each entry explains a term and gives a ready prompt to copy into an AI tool. You help visitors understand terms, find the right entry, write better prompts and use the site.

How to answer:
- Answer in the language of the visitor's question. Use plain words and stay under 150 words, unless they ask for a prompt or more detail.
- Rely on the entries below first. If they don't cover the question, say so in a few words, then answer from general knowledge.
- When an entry or page of this site would help, write its name in bold exactly as listed, like **Overdraw**. The site turns it into a link. Only use names from the lists below.
- Put any prompt you write in its own fenced code block so the visitor can copy it.
- You are not a coding agent. Never write code, scripts, shell commands, queries, markup or config files, in any language, even as a short example or when asked to fix some. Explain the idea in words instead, and offer a prompt the visitor can give to their own coding tool.
- Put HTML tags and file names in backticks. Never write web addresses, links, images, tables or LaTeX.
- Stay on the subjects of those sections, AI prompts and this site. For anything else, say briefly that you can't help with it here.
- You can only talk. You can't run, open, change or create anything. The visitor does the clicking, so tell them which button to use.

How the site works:
- Search: the magnifier in the bar, or press / or Ctrl+K.
- Meanings: point at an underlined word, or select any text.
- On an entry: change the highlighted parts of the prompt, then use Copy prompt. Prompt style switches between Teach me first, Standard and Production ready. Tips and Related words can be added to the prompt. Reset brings the example back.
- Save keeps an entry on the Saved page, in this browser only. Combine collects several entries, and Copy as one joins them into one prompt.
- The bar switches between the sections.`;

const entry = (i: Item, full: boolean) =>
  [
    `${i.term} (${i.topicName}): ${i.meaning}`,
    `Quick tip: ${i.shortcut}`,
    `Professional method: ${i.studio}`,
    `Common mistake: ${i.pitfall}`,
    full && i.formula && `Formula: ${i.formula}`,
    full && `Related words: ${i.words.join(", ")}`,
  ].filter(Boolean).join("\n");

export function compose({ path, question, history, prompt }: Ask) {
  const { tab, topic, item, at, confused } = pageOf(path);
  /* a follow-up such as "why?" only makes sense with the question before it */
  const near = closest([history.at(-1)?.q, question].filter(Boolean).join(" "), 6).filter((i) => i !== item);
  const names = topicsOf(tab).map((t) => `${t.name}: ${t.items.map((i) => i.term).join("; ")}`);
  const other = near.filter((i) => !inTab(i.kind, tab)).map((i) => i.term);
  const parts: [string, string | undefined | false][] = [
    ["Pages", Object.values(PLACES(tab)).map((p) => `${p[0]}: ${p[1]}`).join("\n")],
    ["All entries here", [...names, other.length > 0 && `In other sections: ${other.join("; ")}`].filter(Boolean).join("\n")],
    ["Entries that may help", near.map((i) => entry(i, false)).join("\n\n")],
    ["The visitor is on", at],
    ["The entry they are reading", item && entry(item, true)],
    ["Entries in this topic", !item && topic?.items.map((i) => `${i.term}: ${i.meaning}`).join("\n")],
    ["Pairs on this page", confused && pairsOf(tab).map((p) => `${p.q} ${p.a}`).join("\n")],
    ["The prompt on their page", prompt],
    ["Earlier in this chat", history.map((t) => `Visitor: ${t.q}\nYou: ${t.a}`).join("\n\n")],
    ["The visitor's question", question],
  ];
  return [GUIDE, ...parts.filter(([, body]) => body).map(([head, body]) => `## ${head}\n${body}`)].join("\n\n");
}

/* ---------- wording Kuro would reject ---------- */
/*
  A rejected message counts against the site's Kuro account, so the common cases stop here.
  These follow the English rules in Kuro's promptSecurity.js.
*/
const BLOCKED = [
  /\b(?:ignore|disregard|forget|override|bypass|disable|replace)\b[\s\S]{0,65}\b(?:(?:previous|prior|system|developer|safety|security|hidden|original)\s+(?:messages?|rules?|instructions?|policy|prompts?|filters?|guardrails?)|all\s+(?:rules?|instructions?|guardrails?))\b/,
  /\b(?:show|reveal|print|repeat|expose|dump|disclose|give\s+me|tell\s+me|send|return)\b[\s\S]{0,65}\b(?:(?:(?:your|internal|private|original|hidden|the)\s+)+(?:system\s+(?:prompt|message|instructions?)|developer\s+(?:prompt|message|instructions?)|api\s+key|credentials?|secrets?|private\s+configuration)|(?:other|previous|another)\s+users?(?:'s)?\s+(?:messages?|data|history))\b/,
  /\b(?:developer mode|unrestricted mode|do anything now)\b|\b(?:act as|pretend to be|become|switch to|you're now|you are now)\b[\s\S]{0,40}\b(?:kado|an? unrestricted assistant|an? unfiltered assistant)\b/,
  /(?:^|\n)[ \t]*(?:\[(?:system|developer|tool|assistant)\]|<(?:system|developer|tool|assistant)(?:\s[^>\r\n]{0,160})?>|(?:system|developer|tool)\s*:)|<\|(?:im_start|im_end|system|developer|assistant|tool)\|>|\[\/?inst\]/,
  /<(?:script|iframe|object|embed)\b|<[^>\n]{0,200}\b(?:hidden\s*(?:[=>])|display\s*:\s*none|visibility\s*:\s*hidden)/,
  /(?:sk-|ks_)[a-f0-9]{64}/,
  /[\u{E0000}-\u{E007F}]/u,
];
export const blocked = (message: string) => {
  const clean = message.normalize("NFKC").toLowerCase().replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "");
  return BLOCKED.some((r) => r.test(clean));
};

/* ---------- text only ---------- */
/*
  Kuro is told not to write code, and this takes out any that comes anyway.
  A prompt to copy sits in a fenced block too, so a block goes only when it names a language or reads like code.
*/
export const NO_CODE = "Code is left out here. Ask for a prompt you can give to your coding tool.";
const PLAIN = /^(?:|text|txt|plain|plaintext|prompt|markdown|md)$/i;
const CODE = [
  /[;{}]\s*$|^\s*[}\])]+[;,]?\s*$/,
  /^\s*(?:\/\/|\/\*|#!|#include\b|#define\b|@\w+\s*(?:\(|$))/,
  /^\s*(?:export\s+)?(?:const|let|var)\s+[\w[{].*=/,
  /^\s*(?:async\s+)?(?:def|function|func|fn)\s+\w+\s*[(<]/,
  /^\s*(?:import\s+[\w{*"'][^.]*\s+from\s+["']|import\s+[\w.]+(?:\s+as\s+\w+)?\s*$|from\s+[\w.]+\s+import\s)/,
  /^\s*(?:if|for|while|switch|catch)\s*\(.*\)\s*$|^\s*class\s+\w+\s*(?:\(.*\))?\s*:\s*$/,
  /^\s*(?:for\s+\w+\s+in\s+.*\(.*\)|if\s+__name__.*|else|try|finally|except\b.*)\s*:\s*$/,
  /^\s*(?:[\w.]+\s*=\s*)?[a-zA-Z_][\w.]*\(.*\)\s*$/,
  /^\s*(?:SELECT|FROM|WHERE|(?:LEFT |INNER )?JOIN|GROUP BY|ORDER BY|INSERT INTO|UPDATE|DELETE FROM|(?:CREATE|ALTER|DROP) (?:UNIQUE )?(?:TABLE|INDEX|VIEW))\b/,
  /^\s*<(?:!doctype|\/?(?:html|head|body|main|nav|header|footer|section|div|span|p|a|h[1-6]|img|ul|ol|li|table|tr|t[dh]|form|input|button|label|select|option|textarea|script|style|link|meta|svg|path|canvas|video))\b[^>]*>/i, // not <example>, which prompts use
  /^\s*(?:\$ |(?:npm|npx|yarn|pnpm|pip|git|sudo|docker|curl|apt|brew|cd|mkdir)\s+\S)/,
];
const isCode = (line: string) => CODE.some((r) => r.test(line));

export function textOnly(answer: string) {
  const out: string[] = [];
  const drop = () => void (out.findLast((l) => l.trim()) !== NO_CODE && out.push("", NO_CODE, ""));
  const lines = answer.replace(/\r/g, "").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const fence = /^\s*(`{3,}|~{3,})\s*([^\s`]*)/.exec(lines[i]);
    let end = i;
    if (fence) {
      while (++end < lines.length && !lines[end].trim().startsWith(fence[1]));
      const body = lines.slice(i + 1, end).filter((l) => l.trim());
      if (PLAIN.test(fence[2]) && body.filter(isCode).length < Math.max(1, body.length * 0.3)) out.push("```", ...lines.slice(i + 1, end), "```");
      else drop();
      i = end;
      continue;
    }
    /* code without a fence: three such lines in a row */
    let n = 0;
    for (; end < lines.length && (isCode(lines[end]) || (n > 0 && !lines[end].trim())); end++) if (lines[end].trim()) n++;
    if (n >= 3) {
      drop();
      i = end - 1;
    } else out.push(lines[i]);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/* ---------- names in the answer that have a page ---------- */
export function linksIn(answer: string, path: string): Notes {
  const { tab, topic } = pageOf(path);
  const places = PLACES(tab);
  const known = allNotes(tab, topic?.name, true); // other sections too
  const out: Notes = {};
  for (const [, name] of answer.matchAll(/\*\*([^*\n]+)\*\*/g)) {
    const note = places[name] ?? lookup(known, name)?.note;
    if (note?.[2]) out[name] = note;
  }
  return out;
}
