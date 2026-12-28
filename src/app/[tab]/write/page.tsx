import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Shell } from "@/components/shell";
import { WriteForm } from "@/components/write-form";
import { TABS, TAB_KEYS, isTab } from "@/lib/data";
import { meta } from "@/lib/meta";

export const generateStaticParams = () => TAB_KEYS.map((tab) => ({ tab }));
export async function generateMetadata({ params }: PageProps<"/[tab]/write">): Promise<Metadata> {
  const { tab } = await params;
  return isTab(tab) ? meta({ title: `Write your own prompt: ${TABS[tab].name}`, description: "Fill in five parts and copy the result as one prompt.", path: `/${tab}/write` }) : {};
}

export default async function Write({ params }: PageProps<"/[tab]/write">) {
  const { tab } = await params;
  if (!isTab(tab)) notFound();
  return (
    <Shell tab={tab} title="Write your own prompt" lead="Replace the example with your own details." crumbs={[[TABS[tab].name, `/${tab}`]]}>
      <WriteForm key={tab} tab={tab} />
    </Shell>
  );
}
