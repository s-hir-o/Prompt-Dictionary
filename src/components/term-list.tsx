import type { Item, Tab } from "@/lib/data";
import { hrefOf } from "@/lib/data";
import { CopyTerm } from "./copy-term";
import { Go } from "./go";
import { Title } from "./shell";

export function TermList({ items, tab }: { items: Item[]; tab: Tab }) {
  return (
    <ul className="focus-list">
      {items.map((i) => (
        <li key={i.slug} className="group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 border-b border-line py-5 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_auto] md:py-6">
          <h2 className="text-[clamp(21px,2vw,29px)] leading-[1.15] font-medium tracking-[-0.02em]">
            <Go href={hrefOf(i, tab)} className="after:absolute after:inset-0"><Title name={`t-${i.slug}`}>{i.term}</Title></Go>
          </h2>
          <p className="text-[16px] leading-snug text-soft max-md:col-start-1 max-md:mt-1.5 md:text-[17px]">{i.meaning}</p>
          <div className="relative z-1 max-md:col-start-2 max-md:row-span-2 max-md:row-start-1"><CopyTerm slug={i.slug} term={i.term} /></div>
        </li>
      ))}
    </ul>
  );
}
