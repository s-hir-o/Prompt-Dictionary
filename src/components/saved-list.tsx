"use client";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { toggleSaved, useStore } from "@/lib/store";
import { TABS, TAB_KEYS } from "@/lib/tabs";
import { CopyTerm } from "./copy-term";
import { Go } from "./go";
import { Title } from "./shell";

interface Row { slug: string; term: string; meaning: string; href: string; group: string }

export function SavedList({ all }: { all: Row[] }) {
  const saved = useStore((s) => s.saved);
  const rows = all.filter((r) => saved.includes(r.slug));
  if (!rows.length) return <p className="pb-16 text-[21px]">Nothing saved yet. Open a term and choose Save.</p>;
  return TAB_KEYS.map((k) => TABS[k].name).map((g) => {
    const mine = rows.filter((r) => r.group === g);
    return mine.length > 0 && (
      <section key={g} className="pb-14">
        <h2 className="text-[21px] font-semibold tracking-tight">{g}</h2>
        <ul className="mt-2">
          <AnimatePresence initial={false}>
            {mine.map((r) => (
              <motion.li key={r.slug} layout="position" exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="relative flex items-center gap-3 border-b border-line py-5">
                <div className="min-w-0 grow">
                  <h3 className="text-[clamp(20px,1.8vw,26px)] leading-[1.15] font-medium tracking-[-0.02em]"><Go href={r.href} className="after:absolute after:inset-0"><Title name={`t-${r.slug}`}>{r.term}</Title></Go></h3>
                  <p className="mt-1.5 text-[16px] leading-snug text-soft">{r.meaning}</p>
                </div>
                <div className="relative z-1 flex items-center gap-1">
                  <CopyTerm slug={r.slug} term={r.term} />
                  <button type="button" aria-label={`Remove ${r.term}`} className="grid size-11 place-items-center rounded-full text-soft transition-colors hover:bg-tint hover:text-ink" onClick={() => toggleSaved(r.slug)}><X size={18} /></button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </section>
    );
  });
}
