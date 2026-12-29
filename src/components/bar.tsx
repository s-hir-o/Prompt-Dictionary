"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence } from "motion/react";
import { Bookmark, MessageCircle, Search as SearchIcon, X } from "lucide-react";
import { set, getState, useStore } from "@/lib/store";
import { ASSISTANT } from "@/lib/site";
import { TABS, TAB_KEYS, tabOf } from "@/lib/tabs";
import { Assistant } from "./assistant";
import { Copy } from "./copy";
import { Glass } from "./glass";
import { Pick } from "./pick";
import { SearchPanel } from "./search-panel";

/* The one control that stays with you: tabs, search, saved and the assistant, on glass. */
export function Bar() {
  const path = usePathname();
  const tab = tabOf(path);
  const router = useRouter();
  const [searching, setSearching] = useState(false);
  const [asking, setAsking] = useState(false);
  const [onField, setOnField] = useState(true);
  const saved = useStore((s) => s.saved.length);
  const picked = useStore((s) => s.picked);

  /* the gold marker slides to the tab you are in */
  const nav = useRef<HTMLElement>(null);
  const [mark, setMark] = useState<{ left: number; width: number }>();
  useLayoutEffect(() => {
    const fit = () => {
      const a = nav.current?.querySelector<HTMLElement>("[aria-current]");
      if (a) setMark({ left: a.offsetLeft, width: a.offsetWidth });
    };
    fit();
    const ro = new ResizeObserver(fit);
    if (nav.current) ro.observe(nav.current);
    return () => ro.disconnect();
  }, [tab]);

  /* light text over the coloured top, dark text over the white sheet */
  const look = useCallback(() => {
    const sheet = [...document.querySelectorAll<HTMLElement>(".sheet")].find((e) => e.offsetParent);
    const bar = document.getElementById("bar");
    if (sheet && bar) setOnField(sheet.getBoundingClientRect().top > bar.getBoundingClientRect().top + 26);
  }, []);
  useEffect(() => {
    const id = requestAnimationFrame(look);
    addEventListener("scroll", look, { passive: true });
    addEventListener("resize", look);
    return () => {
      cancelAnimationFrame(id);
      removeEventListener("scroll", look);
      removeEventListener("resize", look);
    };
  }, [look, path]);

  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName));
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setSearching(true);
      }
    };
    const ask = () => setSearching(true);
    addEventListener("keydown", keys);
    addEventListener("open-search", ask);
    return () => {
      removeEventListener("keydown", keys);
      removeEventListener("open-search", ask);
    };
  }, []);

  const round = "relative grid size-11 flex-none place-items-center rounded-full transition-colors duration-200 hover:bg-current/10";
  return (
    <div data-tab={tab}>
      <Glass later id="bar" radius={30} edge={20} bend={22} fog={6} className={`fixed bottom-[max(16px,env(safe-area-inset-bottom))] left-1/2 z-40 -translate-x-1/2 md:top-4 md:bottom-auto ${onField ? "on-field" : ""}`}>
        <nav ref={nav} aria-label="Main" className="relative flex items-center gap-0.5 p-1.5 sm:gap-1 sm:p-2">
          {mark && <span aria-hidden data-thumb className="absolute left-0 h-11 rounded-full bg-gold shadow-[0_2px_8px_rgb(20_6_12/.2)] transition-[translate,width] duration-500 ease-soft" style={{ width: mark.width, translate: mark.left }} />}
          {/* four names need a wide screen; on smaller ones they become one menu */}
          <Pick
            label="Field"
            value={TABS[tab].name}
            options={TAB_KEYS.map((k) => TABS[k].name)}
            onChange={(v) => router.push(`/${TAB_KEYS.find((k) => TABS[k].name === v)}`)}
            className="h-11 rounded-full bg-gold px-4 text-[15px] font-medium whitespace-nowrap text-[#2a1a10] xl:hidden"
          />
          {TAB_KEYS.map((k) => (
            <Link key={k} href={`/${k}`} aria-current={tab === k ? "true" : undefined} className={`relative grid h-11 place-items-center rounded-full px-3 text-[15px] font-medium whitespace-nowrap transition-colors duration-300 max-xl:hidden xl:px-5 ${tab === k ? "text-[#2a1a10]" : "hover:bg-current/10"}`}>
              {TABS[k].name}
            </Link>
          ))}
          <span aria-hidden className="mx-1 h-5 w-px bg-current/20 max-sm:hidden" />
          <button type="button" aria-label="Search" className={round} onClick={() => setSearching(true)}><SearchIcon size={19} strokeWidth={2.2} /></button>
          <Link href={`/${tab}/saved`} aria-label={saved ? `Saved, ${saved}` : "Saved"} className={round}>
            <Bookmark size={19} strokeWidth={2.2} fill={saved ? "currentColor" : "none"} />
          </Link>
          {ASSISTANT && <button type="button" aria-label="Ask Kuro" aria-expanded={asking} className={round} onClick={() => setAsking((o) => !o)}><MessageCircle size={19} strokeWidth={2.2} fill={asking ? "currentColor" : "none"} /></button>}
        </nav>
      </Glass>
      <AnimatePresence>
        {picked.length > 0 && (
          <Glass key="tray" radius={30} edge={20} bend={22} className="fixed bottom-[calc(max(16px,env(safe-area-inset-bottom))+72px)] left-1/2 z-40 w-max md:bottom-5" style={{ x: "-50%" }} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 24 }} transition={{ type: "spring", stiffness: 420, damping: 36 }}>
            <div className="flex items-center gap-2 p-2 pl-5 text-[15px]">
              <span className="font-medium whitespace-nowrap" aria-live="polite">{picked.length} {picked.length === 1 ? "term" : "terms"}</span>
              <Copy label="Copy as one" className="pill main ml-2" get={async () => {
                const [{ BY_SLUG }, { combined, NONE }] = await Promise.all([import("@/lib/data"), import("@/lib/prompt")]);
                const s = getState();
                return combined(s.picked.filter((p) => BY_SLUG.has(p)).map((p) => ({ item: BY_SLUG.get(p)!, added: s.added[p] ?? NONE })), s);
              }} />
              <button type="button" aria-label="Clear" className={round} onClick={() => set({ picked: [] })}><X size={18} strokeWidth={2.2} /></button>
            </div>
          </Glass>
        )}
      </AnimatePresence>
      <SearchPanel open={searching} onOpenChange={setSearching} tab={tab} />
      {ASSISTANT && <Assistant open={asking} onOpenChange={setAsking} tab={tab} />}
    </div>
  );
}
