import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BeforeAfter } from "@/compare/before-after";
import { TERMS } from "@/compare/data";
import { Ad } from "@/components/ad";
import { Copy } from "@/components/copy-text";
import { Go } from "@/components/go";
import { Marked } from "@/components/marked";
import { PromptPanel } from "@/components/prompt-panel";
import { Section } from "@/components/section";
import { Shell, Title } from "@/components/shell";
import { BY_TERM, TABS, TAB_KEYS, hrefOf, isTab, homeOf, topicOf, topicsOf, type Item } from "@/lib/data";
import { DEMOS, demoSlug } from "@/lib/demos";
import { abs, jsonLd, meta } from "@/lib/meta";
import { noteOf, notesFor } from "@/lib/notes";

export const generateStaticParams = () =>
  TAB_KEYS.flatMap((tab) => topicsOf(tab).flatMap((t) => t.items.map((i) => ({ tab, topic: t.slug, term: i.slug }))));

type Props = PageProps<"/[tab]/[topic]/[term]">;
async function find(params: Props["params"]) {
  const { tab, topic, term } = await params;
  const t = isTab(tab) ? topicOf(tab, topic) : undefined;
  const at = t?.items.findIndex((i) => i.slug === term) ?? -1;
  return isTab(tab) && t && at >= 0 ? { tab, t, at, item: t.items[at] } : null;
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = await find(params);
  return f ? meta({ title: f.item.term, description: f.item.meaning, path: hrefOf(f.item, f.tab), main: hrefOf(f.item, homeOf(f.item, "game")) }) : {};
}

export default async function TermPage({ params }: Props) {
  const f = await find(params);
  if (!f) notFound();
  const { tab, t, at, item } = f;
  const texts = [item.meaning, item.prompt, item.shortcut, item.studio, item.pitfall, ...Object.values(item.alt ?? {}), ...Object.values(item.native ?? {})];
  const notes = notesFor(texts, tab, t.name, item);
  const words = item.words.map((w) => noteOf(w, tab, t.name) ?? null);
  const demo = item.lab && DEMOS.find((d) => d.id === item.lab);
  const see = (item.see ?? []).map((s) => BY_TERM.get(s)!);
  const n = t.items.length;
  const near = (i: Item, label: string, right = false) => (
    <Go href={hrefOf(i, tab)} className={`group block py-8 ${right ? "text-right" : ""}`}>
      <span className="text-[15px] text-soft">{label}</span>
      <span className="mt-1 block text-[clamp(19px,2.7vw,38px)] leading-[1.1] font-medium [overflow-wrap:anywhere] tracking-[-0.026em] transition-colors duration-300 group-hover:text-accent">
        <Title name={`t-${i.slug}`}>{i.term}</Title>
      </span>
    </Go>
  );
  const crumbs: [string, string][] = [[TABS[tab].name, `/${tab}`], [t.name, `/${tab}/${t.slug}`]];
  const facts = {
    "@graph": [
      { "@type": "DefinedTerm", name: item.term, description: item.meaning, url: abs(hrefOf(item, homeOf(item, "game"))) },
      { "@type": "BreadcrumbList", itemListElement: [...crumbs, [item.term, hrefOf(item, tab)]].map(([name, href], n) => ({ "@type": "ListItem", position: n + 1, name, item: abs(href) })) },
    ],
  };
  return (
    <Shell tab={tab} title={item.term} name={`t-${item.slug}`} lead={<Marked text={item.meaning} notes={notes} />} crumbs={crumbs}>
      <PromptPanel key={item.slug} item={item} notes={notes} words={words} />
      {tab === "game" && <BeforeAfter term={item.term} i={2} />}
      {item.formula && (
        <Section title="Formula" i={3}>
          <pre tabIndex={0} className="overflow-x-auto rounded-3xl bg-tint p-6 font-mono text-[15px] leading-relaxed">{item.formula}</pre>
          <Copy text={item.formula} label="Copy formula" className="pill small mt-4" />
        </Section>
      )}
      {(demo || see.length > 0) && (
        <Section title="See also" i={4}>
          <ul className="flex flex-wrap gap-x-8 gap-y-2 text-[18px]">
            {demo && <li><Go href={`/game/demos/${demoSlug(demo.id)}`} className="inline-block py-1 text-accent underline decoration-1 underline-offset-4">Live demo: {demo.name}</Go></li>}
            {see.map((s) => <li key={s.slug}><Go href={hrefOf(s, tab)} className="inline-block py-1 underline decoration-line decoration-1 underline-offset-4 transition-colors duration-300 hover:decoration-current" data-note={s.term} data-meaning={s.meaning}>{s.term}</Go></li>)}
          </ul>
        </Section>
      )}
      {!(tab === "game" && TERMS[item.term]) && <Ad key={`ad-${item.slug}`} />}
      <nav aria-label="Previous and next" className="grid grid-cols-2 gap-5 border-t border-line md:gap-8">
        {near(t.items[(at + n - 1) % n], "Previous")}
        {near(t.items[(at + 1) % n], "Next", true)}
      </nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(facts)} />
    </Shell>
  );
}
