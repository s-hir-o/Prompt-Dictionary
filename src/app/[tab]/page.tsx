import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Home } from "@/components/home";
import { TABS, TAB_KEYS, isTab } from "@/lib/data";
import { meta } from "@/lib/meta";

export const generateStaticParams = () => TAB_KEYS.map((tab) => ({ tab }));
export async function generateMetadata({ params }: PageProps<"/[tab]">): Promise<Metadata> {
  const { tab } = await params;
  return isTab(tab) ? meta({ title: TABS[tab].name, description: `${TABS[tab].line} Look up a term, see what it means, and copy a ready prompt.`, path: `/${tab}` }) : {};
}

export default async function Page({ params }: PageProps<"/[tab]">) {
  const { tab } = await params;
  if (!isTab(tab)) notFound();
  return <Home tab={tab} />;
}
