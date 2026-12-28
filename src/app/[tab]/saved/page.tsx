import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SavedList } from "@/components/saved-list";
import { Shell } from "@/components/shell";
import { ITEMS, TABS, TAB_KEYS, homeOf, hrefOf, isTab } from "@/lib/data";
import { meta } from "@/lib/meta";

export const generateStaticParams = () => TAB_KEYS.map((tab) => ({ tab }));
export async function generateMetadata({ params }: PageProps<"/[tab]/saved">): Promise<Metadata> {
  const { tab } = await params;
  return isTab(tab) ? meta({ title: `Saved: ${TABS[tab].name}`, description: "The terms you saved in this browser.", path: `/${tab}/saved`, index: false }) : {};
}

export default async function Saved({ params }: PageProps<"/[tab]/saved">) {
  const { tab } = await params;
  if (!isTab(tab)) notFound();
  const all = ITEMS.map((i) => ({ slug: i.slug, term: i.term, meaning: i.meaning, href: hrefOf(i, tab), group: TABS[homeOf(i, "game")].name }));
  return (
    <Shell tab={tab} title="Saved" lead="Kept in this browser." crumbs={[[TABS[tab].name, `/${tab}`]]}>
      <SavedList all={all} />
    </Shell>
  );
}
