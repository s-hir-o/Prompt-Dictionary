import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Ad } from "@/components/ad";
import { Shell } from "@/components/shell";
import { TermList } from "@/components/term-list";
import { TABS, TAB_KEYS, isTab, topicOf, topicsOf } from "@/lib/data";
import { meta } from "@/lib/meta";

export const generateStaticParams = () => TAB_KEYS.flatMap((tab) => topicsOf(tab).map((t) => ({ tab, topic: t.slug })));
export async function generateMetadata({ params }: PageProps<"/[tab]/[topic]">): Promise<Metadata> {
  const { tab, topic } = await params;
  const t = isTab(tab) && topicOf(tab, topic);
  return t ? meta({ title: t.name, description: `${t.note} ${t.items.length} terms, each with a ready prompt to copy.`, path: `/${tab}/${topic}`, main: `/${t.kind === "any" ? TAB_KEYS[0] : tab}/${topic}` }) : {};
}

export default async function TopicPage({ params }: PageProps<"/[tab]/[topic]">) {
  const { tab, topic } = await params;
  const t = isTab(tab) && topicOf(tab, topic);
  if (!t || !isTab(tab)) notFound();
  return (
    <Shell tab={tab} title={t.name} name={`topic-${t.slug}`} lead={t.note} crumbs={[[TABS[tab].name, `/${tab}`]]}>
      <div className="rise pb-14"><TermList items={t.items} tab={tab} /></div>
      <Ad key={t.slug} />
    </Shell>
  );
}
