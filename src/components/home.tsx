import { ArrowUpRight } from "lucide-react";
import { Go } from "./go";
import { Marked } from "./marked";
import { SearchButton } from "./search-panel";
import { Shell, Title } from "./shell";
import { TABS, topicsOf, type Tab } from "@/lib/data";
import { termNote, type Notes } from "@/lib/notes";

/* one sentence from the trade, with its own words ready to explain */
const LINE: Record<Tab, { text: string; words: [string, string][] }> = {
  game: {
    text: "Cut the overdraw, batch your draw calls, and the frame budget has room for volumetric clouds.",
    words: [["overdraw", "Overdraw"], ["batch your draw calls", "Draw call batching"], ["frame budget", "Frame budget"], ["volumetric clouds", "Volumetric clouds"]],
  },
  sde: {
    text: "Read the query plan, add the right index, then cache whatever is still slow.",
    words: [["query plan", "Query plan"], ["index", "Index"], ["cache", "Caching"]],
  },
  ee: {
    text: "Prove the voltage divider, tighten the layer stackup, and pass the design rule check first time.",
    words: [["voltage divider", "Voltage divider"], ["layer stackup", "Layer stackup"], ["design rule check", "Design rule check"]],
  },
  arch: {
    text: "Start with a massing study, cut the section drawing, then clear every clash before site.",
    words: [["massing study", "Massing study"], ["section drawing", "Section drawing"], ["clash", "Clash detection"]],
  },
};

export function Home({ tab }: { tab: Tab }) {
  const topics = topicsOf(tab);
  const line = LINE[tab];
  const notes: Notes = Object.fromEntries(line.words.map(([w, t]) => [w, termNote(t, tab)]));
  const extra: [string, string, string][] = [
    ...(tab === "game" ? [["Live demos", "/game/demos/interp-follow", "Change a setting and watch what happens."], ["Before and after", "/compare", "What each graphics setting changes, shown in real games."]] as [string, string, string][] : []),
    ["Often confused", `/${tab}/confused`, "Two terms that sound alike, and how they differ."],
    ["Write your own prompt", `/${tab}/write`, "Fill in five parts and copy the result."],
  ];
  return (
    <Shell
      tab={tab}
      title={TABS[tab].name}
      top={
        <div className="flex min-h-[calc(82svh-170px)] flex-col justify-between gap-12 pt-[clamp(48px,11vh,120px)]">
          <div>
            <h1 className="sr-only">{TABS[tab].name}</h1>
            <p data-intro className="hero-line display max-w-[17ch] text-[clamp(38px,6.7vw,104px)] lg:max-w-[19ch]">
              <Title name="page"><Marked text={line.text} notes={notes} /></Title>
            </p>
          </div>
          <div className="rise flex flex-wrap items-center justify-between gap-x-10 gap-y-5" style={{ "--i": 2 } as React.CSSProperties}>
            <p className="max-w-[34ch] text-[17px] leading-snug text-balance text-ivory/80">
              <span className="pointer-coarse:hidden">Point at a word you don&apos;t know, or select any text.</span>
              <span className="hidden pointer-coarse:inline">Tap a word you don&apos;t know, or select any text.</span>
            </p>
            <SearchButton count={topics.reduce((n, t) => n + t.items.length, 0)} />
          </div>
        </div>
      }
    >
      <ul className="focus-list">
        {topics.map((t) => (
          <li key={t.slug} className="relative grid gap-x-8 gap-y-1.5 border-b border-line py-6 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)_40px] md:items-baseline md:py-7">
            <h2 className="text-[clamp(28px,3.7vw,54px)] leading-[1.06] font-medium tracking-[-0.032em]">
              <Go href={`/${tab}/${t.slug}`} className="after:absolute after:inset-0"><Title name={`topic-${t.slug}`}>{t.name}</Title></Go>
            </h2>
            <p className="max-w-[46ch] text-[17px] leading-snug text-soft">{t.note}</p>
            <span className="text-right text-[17px] text-soft tabular-nums max-md:absolute max-md:top-8 max-md:right-0" aria-label={`${t.items.length} terms`}>{t.items.length}</span>
          </li>
        ))}
      </ul>
      <ul className={`grid gap-x-10 gap-y-8 pt-14 pb-14 ${extra.length > 3 ? "md:grid-cols-2 xl:grid-cols-4" : "md:grid-cols-3"}`}>
        {extra.map(([name, href, note]) => (
          <li key={href} className="group relative">
            <Go href={href} className="inline-flex items-center gap-1.5 text-[20px] font-medium tracking-tight after:absolute after:inset-0">
              {name}
              <ArrowUpRight size={19} strokeWidth={2} className="transition-transform duration-300 ease-soft group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Go>
            <p className="mt-1 max-w-[34ch] text-[16px] leading-snug text-soft">{note}</p>
          </li>
        ))}
      </ul>
    </Shell>
  );
}
