import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DemoStage } from "@/components/demo";
import { Go } from "@/components/go";
import { Shell } from "@/components/shell";
import { BY_TERM, TABS, hrefOf } from "@/lib/data";
import { DEMOS, GROUPS, demoSlug } from "@/lib/demos";
import { meta } from "@/lib/meta";

export const generateStaticParams = () => DEMOS.map((d) => ({ demo: demoSlug(d.id) }));
type Props = PageProps<"/game/demos/[demo]">;
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { demo } = await params;
  const d = DEMOS.find((x) => demoSlug(x.id) === demo);
  return d ? meta({ title: `${d.name}: live demo`, description: d.note, path: `/game/demos/${demo}` }) : {};
}

export default async function DemoPage({ params }: Props) {
  const { demo } = await params;
  const d = DEMOS.find((x) => demoSlug(x.id) === demo);
  if (!d) notFound();
  return (
    <Shell tab="game" title={d.name} name="demo" lead={d.note} crumbs={[[TABS.game.name, "/game"], ["Live demos", `/game/demos/${demoSlug(DEMOS[0].id)}`]]}>
      <div className="grid gap-x-12 gap-y-8 pb-14 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Demos" className="flex gap-x-1.5 overflow-x-auto [scrollbar-width:none] lg:block">
          {GROUPS.map((g) => (
            <div key={g} className="contents lg:block lg:[&:not(:first-child)]:mt-7">
              <h2 className="mb-1.5 px-4 text-[15px] font-semibold max-lg:hidden">{g}</h2>
              {DEMOS.filter((x) => x.group === g).map((x) => (
                <Go key={x.id} href={`/game/demos/${demoSlug(x.id)}`} scroll={false} aria-current={x === d ? "page" : undefined} className={`flex-none rounded-full px-4 py-2 text-[15px] whitespace-nowrap transition-colors duration-300 lg:block ${x === d ? "bg-tint font-medium text-ink" : "text-soft hover:text-ink"}`}>{x.name}</Go>
              ))}
            </div>
          ))}
        </nav>
        <div className="min-w-0">
          <DemoStage key={d.id} id={d.id} />
          <ul className="mt-5 flex flex-wrap gap-x-7 gap-y-1 text-[17px]">
            {d.terms.map((t) => <li key={t}><Go href={hrefOf(BY_TERM.get(t)!, "game")} className="inline-block py-1 underline decoration-line decoration-1 underline-offset-4 hover:decoration-current" data-note={t} data-meaning={BY_TERM.get(t)!.meaning}>{t}</Go></li>)}
          </ul>
        </div>
      </div>
    </Shell>
  );
}
