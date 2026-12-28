"use client";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { Search as SearchIcon } from "lucide-react";
import type { Tab } from "@/lib/data";

type Lib = typeof import("@/lib/search") & typeof import("@/lib/data");

export function SearchButton({ count }: { count: number }) {
  return (
    <button type="button" onClick={() => dispatchEvent(new Event("open-search"))} className="flex min-h-14 w-full max-w-[420px] items-center gap-3 rounded-full bg-ivory/10 px-6 text-left text-[17px] text-ivory/80 ring-1 ring-ivory/20 transition-colors duration-300 hover:bg-ivory/16 hover:text-ivory">
      <SearchIcon size={19} strokeWidth={2.2} />
      <span className="grow">Search {count} terms</span>
      <kbd className="rounded-lg bg-ivory/12 px-2 py-0.5 font-sans text-[14px] max-md:hidden">/</kbd>
    </button>
  );
}

export function SearchPanel({ open, onOpenChange, tab }: { open: boolean; onOpenChange: (o: boolean) => void; tab: Tab }) {
  const router = useRouter();
  const [lib, setLib] = useState<Lib>();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const query = useDeferredValue(q);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open && !lib) Promise.all([import("@/lib/search"), import("@/lib/data")]).then(([a, b]) => setLib({ ...a, ...b }));
  }, [open, lib]);

  const found = useMemo(() => {
    if (!lib || !query.trim()) return null;
    const r = lib.search(query);
    const mine = r.list.filter((i) => lib.inTab(i.kind, tab));
    const groups = [
      { name: lib.TABS[tab].name, items: mine },
      /* then the other fields, shorter when this one already has answers */
      ...lib.TAB_KEYS.filter((t) => t !== tab).map((t) => {
        const items = r.list.filter((i) => i.kind === lib.TABS[t].kind);
        return { name: lib.TABS[t].name, items: mine.length ? items.slice(0, 4) : items };
      }),
    ].filter((g) => g.items.length);
    return { ...r, groups, flat: groups.flatMap((g) => g.items) };
  }, [lib, query, tab]);

  const flat = found?.flat ?? [];
  const go = (n: number) => {
    if (!lib || !flat[n]) return;
    onOpenChange(false);
    router.push(lib.hrefOf(flat[n], tab));
  };
  const move = (n: number) => {
    const to = Math.max(0, Math.min(flat.length - 1, n));
    setAt(to);
    list.current?.querySelector(`[data-n="${to}"]`)?.scrollIntoView({ block: "nearest" });
  };
  return (
    <Dialog.Root open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) { setQ(""); setAt(0); } }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#140a0e]/45 data-[state=open]:animate-[fade_.25s]" />
        <Dialog.Content data-tab={tab} aria-describedby={undefined} className="frost fixed inset-x-3 top-3 z-50 mx-auto flex max-h-[min(640px,calc(100dvh-24px))] max-w-[680px] flex-col overflow-hidden rounded-[30px] text-ink data-[state=open]:animate-[pop_.32s_var(--ease-soft)] md:top-[12vh] md:max-h-[72vh]">
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          <label className="flex items-center gap-3 px-6">
            <SearchIcon size={20} strokeWidth={2.2} className="flex-none text-soft" />
            <input
              autoFocus
              value={q}
              onChange={(e) => { setQ(e.target.value); setAt(0); }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); move(at + 1); }
                else if (e.key === "ArrowUp") { e.preventDefault(); move(at - 1); }
                else if (e.key === "Enter") { e.preventDefault(); go(at); }
              }}
              placeholder="Search"
              aria-label="Search terms"
              autoComplete="off"
              spellCheck={false}
              className="h-16 w-full bg-transparent text-[20px] outline-none placeholder:text-soft"
            />
          </label>
          {found && (
            <div ref={list} className="overflow-y-auto border-t border-line p-2.5" aria-live="polite">
              {found.as && <p className="px-3.5 pt-2 text-[15px] text-soft">Showing results for {found.as}.</p>}
              {found.loose && <p className="px-3.5 pt-2 text-[15px] text-soft">No exact match. These are the closest.</p>}
              {!flat.length && <p className="px-3.5 py-4 text-[17px]">Nothing found. Try a shorter word.</p>}
              {found.groups.map((g) => (
                <div key={g.name}>
                  <h2 className="px-3.5 pt-3 pb-1.5 text-[14px] font-medium text-soft">{g.name}</h2>
                  <ul>
                    {g.items.map((i) => {
                      const n = flat.indexOf(i);
                      return (
                        <li key={i.slug}>
                          <button type="button" tabIndex={-1} data-n={n} onPointerMove={() => setAt(n)} onClick={() => go(n)} className={`w-full rounded-[18px] px-3.5 py-2.5 text-left transition-colors duration-150 ${n === at ? "bg-ink/8" : ""}`}>
                            <span className="block text-[17px] font-medium">{i.term}</span>
                            <span className="block text-[15px] leading-snug text-soft">{i.meaning}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
