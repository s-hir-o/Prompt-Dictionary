import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Ad } from "@/components/ad";
import { Marked } from "@/components/marked";
import { Shell } from "@/components/shell";
import { TABS, TAB_KEYS, isTab, pairsOf } from "@/lib/data";
import { meta } from "@/lib/meta";
import { notesFor } from "@/lib/notes";

export const generateStaticParams = () => TAB_KEYS.map((tab) => ({ tab }));
export async function generateMetadata({ params }: PageProps<"/[tab]/confused">): Promise<Metadata> {
  const { tab } = await params;
  return isTab(tab) ? meta({ title: `Often confused: ${TABS[tab].name}`, description: "Two terms that sound alike, and how they differ.", path: `/${tab}/confused` }) : {};
}

export default async function Confused({ params }: PageProps<"/[tab]/confused">) {
  const { tab } = await params;
  if (!isTab(tab)) notFound();
  return (
    <Shell tab={tab} title="Often confused" lead="Two terms that sound alike, and how they differ." crumbs={[[TABS[tab].name, `/${tab}`]]}>
      <ul className="focus-list pb-14">
        {pairsOf(tab).map((m) => (
          <li key={m.q} className="grid gap-x-10 gap-y-2.5 border-b border-line py-7 md:grid-cols-2">
            <h2 className="text-[clamp(21px,2vw,29px)] leading-[1.15] font-medium tracking-[-0.02em]">{m.q}</h2>
            <p className="max-w-[56ch] text-[17px] leading-[1.55]"><Marked text={m.a} notes={notesFor([m.a], tab, "")} /></p>
          </li>
        ))}
      </ul>
      <Ad key={tab} />
    </Shell>
  );
}
