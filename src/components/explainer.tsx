"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { ArrowRight, MessageCircle } from "lucide-react";
import type { Note } from "@/lib/notes";
import { ASSISTANT } from "@/lib/site";
import { samePage, tabOf } from "@/lib/tabs";
import { askAssistant } from "./assistant";
import { Glass } from "./glass";

interface Shown {
  note: Note;
  at: DOMRect;
  /* over the coloured top of a page, where the glass is tinted to match */
  field: boolean;
  /* nothing is saved for this text, so offer the assistant */
  unknown?: boolean;
}
const GAP = 10;
const EDGE = 12;
const GLIDE = { type: "spring", stiffness: 480, damping: 38, mass: 0.8 } as const;

/*
  The glass bar. It opens when you point at a marked word, tap it, reach it with the keyboard,
  or select any text on the page.
*/
export function Explainer() {
  const path = usePathname();
  const [shown, setShown] = useState<Shown | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const timer = useRef(0);
  const tab = tabOf(path);
  const topic = path.split("/")[2] ?? "";

  const hint = useRef(0);
  const open = useCallback((s: Shown, wait = 0) => {
    clearTimeout(timer.current);
    clearTimeout(hint.current);
    timer.current = window.setTimeout(() => setShown(s), wait);
  }, []);
  const close = useCallback((wait = 0) => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShown(null), wait);
  }, []);

  /* a new page starts with nothing open */
  useLayoutEffect(() => () => { clearTimeout(timer.current); setShown(null); }, [path]);

  useEffect(() => {
    const noteOn = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>("[data-note]") : null);
    const read = (el: HTMLElement): Note => [el.dataset.note!, el.dataset.meaning!, el.dataset.href];
    const show = (el: HTMLElement, y?: number) => ({ note: read(el), at: box(el, y), field: Boolean(el.closest(".field")) });
    /* a word can wrap over two lines, so use the piece under the pointer */
    const box = (el: HTMLElement, y?: number) => {
      const r = [...el.getClientRects()];
      return (y !== undefined && r.find((b) => y >= b.top - 2 && y <= b.bottom + 2)) || r[0] || el.getBoundingClientRect();
    };
    const over = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (bar.current?.contains(e.target as Node)) return clearTimeout(timer.current);
      const el = noteOn(e.target);
      if (el) open(show(el, e.clientY), bar.current ? 40 : 110);
    };
    const out = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const to = e.relatedTarget as Node | null;
      if ((noteOn(e.target) || bar.current?.contains(e.target as Node)) && !bar.current?.contains(to) && !noteOn(to)) close(220);
    };
    const click = (e: MouseEvent) => {
      if (bar.current?.contains(e.target as Node)) return;
      const el = noteOn(e.target);
      if (el) open(show(el, e.clientY));
      else if (!getSelection()?.toString().trim()) close();
    };
    const focus = (e: FocusEvent) => {
      const el = noteOn(e.target);
      if (!el?.matches(":focus-visible")) return;
      /* wait for the page to finish scrolling to the word */
      clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setShown(show(el)), 160);
    };
    const blur = (e: FocusEvent) => { if (noteOn(e.target) && !bar.current?.contains(e.relatedTarget as Node)) close(150); };
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if ((e.key === "Enter" || e.key === " ") && noteOn(e.target)?.classList.contains("word")) {
        e.preventDefault();
        bar.current?.querySelector("a")?.focus();
      }
    };
    let pick = 0;
    let last = "";
    const select = () => {
      clearTimeout(pick);
      pick = window.setTimeout(async () => {
        const s = getSelection();
        const text = s?.toString().trim() ?? "";
        if (text === last) return;
        last = text;
        if (!s || !s.rangeCount || text.length < 2) return;
        const host = s.anchorNode?.parentElement;
        if (!host?.closest("main, .field") || host.closest("[contenteditable],textarea,input")) return;
        const at = s.getRangeAt(0).getBoundingClientRect();
        const field = Boolean(host.closest(".field"));
        const { explain } = await import("@/lib/notes");
        const note = text.length <= 80 ? explain(text, tab, topic) : undefined;
        if (note) open({ note, at, field });
        else if (text.split(/\s+/).length <= 4) open({ note: [text, "No meaning saved for this yet."], at, field, unknown: true });
      }, 260);
    };
    const scroll = () => { if (bar.current) close(); };
    /* still on a word when the page comes to rest */
    const settled = () => {
      const el = matchMedia("(hover: hover)").matches && document.querySelector<HTMLElement>("[data-note]:hover");
      if (el) open(show(el), 110);
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("click", click);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", blur);
    document.addEventListener("keydown", keys);
    document.addEventListener("selectionchange", select);
    addEventListener("scroll", scroll, { passive: true });
    addEventListener("scrollend", settled);
    addEventListener("resize", scroll);
    /* the front page opens one by itself, to show that it can */
    const first = document.querySelector<HTMLElement>("[data-intro] .word");
    if (first?.offsetParent) hint.current = window.setTimeout(() => { if (scrollY < 40) open(show(first)); }, 1100);
    return () => {
      clearTimeout(pick);
      clearTimeout(hint.current);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("click", click);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", blur);
      document.removeEventListener("keydown", keys);
      document.removeEventListener("selectionchange", select);
      removeEventListener("scroll", scroll);
      removeEventListener("scrollend", settled);
      removeEventListener("resize", scroll);
    };
  }, [open, close, path, tab, topic]);

  return <AnimatePresence>{shown && <Bubble key="bar" ref={bar} shown={shown} tab={tab} path={path} close={close} />}</AnimatePresence>;
}

function Bubble({ ref: bar, shown, tab, path, close }: { ref: RefObject<HTMLDivElement | null>; shown: Shown; tab: string; path: string; close: () => void }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const originY = useMotionValue(1);
  const fresh = useRef(true);
  const still = useReducedMotion();

  /* sit just above the word, or below it when there is no room; glide when moving between words */
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el) return;
    /* hug the text: as wide as its longest line */
    const text = el.querySelector("p")!;
    const line = document.createRange();
    line.selectNodeContents(text);
    text.style.width = "";
    const lines = [...line.getClientRects()];
    const grown = el.getBoundingClientRect().width / el.offsetWidth || 1;
    text.style.width = `${Math.ceil((Math.max(...lines.map((r) => r.right)) - Math.min(...lines.map((r) => r.left))) / grown) + 1}px`;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const nav = document.getElementById("bar")?.getBoundingClientRect();
    const top = nav && nav.top < innerHeight / 2 ? nav.bottom : 0;
    const above = shown.at.top - h - GAP > top + 8;
    const mid = shown.at.left + shown.at.width / 2;
    const toX = Math.round(Math.min(Math.max(mid - w / 2, EDGE), innerWidth - w - EDGE));
    const toY = Math.round(above ? shown.at.top - h - GAP : shown.at.bottom + GAP);
    originY.set(above ? 1 : 0);
    if (still || fresh.current) {
      x.jump(toX);
      y.jump(still ? toY : toY + (above ? 8 : -8));
    } else animate(x, toX, GLIDE);
    if (!still) animate(y, toY, GLIDE);
    fresh.current = false;
  }, [shown, still, bar, x, y, originY]);
  useLayoutEffect(() => () => { fresh.current = true; }, []);

  const [title, meaning, href] = shown.note;
  return (
    <Glass
      ref={bar}
      radius={27}
      edge={20}
      bend={24}
      role="tooltip"
      data-tab={tab}
      className={`explain fixed top-0 left-0 z-50 w-max max-w-[min(390px,calc(100vw-24px))] ${shown.field ? "on-field" : ""}`}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.16 } }}
      transition={{ ...GLIDE, opacity: { duration: 0.18 } }}
      style={{ x, y, originY }}
    >
      <motion.div key={title} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.22 }} className="relative flex items-center gap-3 py-2.5 pr-2.5 pl-5">
        <p className="min-w-0 py-1 text-[15px] leading-[1.35] text-balance">
          <strong className="font-semibold">{title}</strong>
          <span className="ml-2 opacity-90">{meaning}</span>
        </p>
        {href && !samePage(href, path) ? (
          <Link href={href} onClick={() => close()} aria-label={`Open ${title}`} className="explain-go">
            <ArrowRight size={17} strokeWidth={2.2} />
          </Link>
        ) : shown.unknown && ASSISTANT ? (
          <button type="button" onClick={() => { close(); askAssistant(`What does "${title}" mean?`); }} aria-label={`Ask Kuro about ${title}`} className="explain-go">
            <MessageCircle size={17} strokeWidth={2.2} />
          </button>
        ) : (
          <span className="w-2" />
        )}
      </motion.div>
    </Glass>
  );
}
