"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Dialog } from "radix-ui";
import { ArrowUp, Square, X } from "lucide-react";
import { blocks, spans } from "@/lib/blocks";
import type { Tab } from "@/lib/data";
import type { Notes } from "@/lib/notes";
import { ASSISTANT } from "@/lib/site";
import { getState } from "@/lib/store";
import { Copy } from "./copy";
import { noteProps } from "./marked";
import { EXAMPLE } from "./write-form";

interface Said {
  id: number;
  q: string;
  a?: string;
  links?: Notes;
  cut?: boolean;
  error?: string;
}
const MAX = 1000;

/* open the assistant from anywhere, with a question already asked */
export const askAssistant = (question: string) => dispatchEvent(new CustomEvent("ask-assistant", { detail: question }));

const STARTERS: Partial<Record<Tab | "term" | "write" | "any", string[]>> = {
  any: ["Which entry should I start with?", "Help me write a prompt for my project", "How do I use this site?"],
  term: ["Explain this with a simple example", "When should I not use this?", "Help me fit this prompt to my project"],
  write: ["Improve the prompt on this page", "What is missing from my prompt?", "What makes a good check?"],
  game: ["My game stutters when a new area loads. Where do I start?", "Which terms help me make foggy valleys?", "How do I use this site?"],
  ee: ["My board resets when a motor starts. What should I check?", "Which terms matter before I order a PCB?", "How do I use this site?"],
  arch: ["How do I ask for a floor plan I can check?", "Which terms help me model a building?", "How do I use this site?"],
  sde: ["My list page loads slowly. What should I look up?", "Which terms matter before I launch an API?", "How do I use this site?"],
};
const startersFor = (path: string, tab: Tab) => {
  const [, , second, third] = path.split("/");
  return STARTERS[second === "write" ? "write" : third && second !== "demos" ? "term" : tab] ?? STARTERS.any!;
};

/* the prompt on the page as the visitor sees it, with their edits and choices */
async function promptOn(path: string): Promise<string> {
  const [, tab, second, third] = path.split("/");
  const s = getState();
  if (second === "write") return Object.entries(s.own[tab] ?? EXAMPLE[tab as Tab] ?? {}).filter(([, v]) => v.trim()).map(([k, v]) => `${k}: ${v}`).join("\n");
  if (!third || second === "demos") return "";
  const [{ BY_SLUG }, { NONE, promptText }] = await Promise.all([import("@/lib/data"), import("@/lib/prompt")]);
  const item = BY_SLUG.get(third);
  return item ? promptText(item, s, s.added[third] ?? NONE) : "";
}
const waitFor = (s: number) =>
  s < 60 ? `Try again in ${s} seconds.` : s < 5400 ? `Try again in ${Math.ceil(s / 60)} minutes.` : `Try again in ${Math.ceil(s / 3600)} hours.`;

export function Assistant({ open, onOpenChange, tab }: { open: boolean; onOpenChange: (o: boolean) => void; tab: Tab }) {
  const path = usePathname();
  const [said, setSaid] = useState<Said[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const stop = useRef<AbortController>(null);
  const count = useRef(0);
  const box = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const ask = useCallback(async (question: string) => {
    const q = question.trim();
    if (!q || stop.current) return;
    const id = ++count.current;
    const control = (stop.current = new AbortController());
    const history = said.filter((x) => x.a).slice(-4).map(({ q, a }) => ({ q, a: a!.slice(0, 1500) }));
    const finish = (change: Partial<Said>) => setSaid((l) => l.map((x) => (x.id === id ? { ...x, ...change } : x)));
    setSaid((l) => [...l, { id, q }]);
    setBusy(true);
    try {
      const reply = await fetch(ASSISTANT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, question: q, history, prompt: (await promptOn(path)).slice(0, 4000) }),
        signal: control.signal,
      });
      const data = await reply.json();
      finish(reply.ok ? { a: data.answer, links: data.links, cut: data.cut } : { error: [data.error, data.retry && waitFor(data.retry)].filter(Boolean).join(" ") });
    } catch {
      finish({ error: control.signal.aborted ? "Stopped." : "Couldn't reach the assistant. Check your connection and try again." });
    } finally {
      if (stop.current === control) {
        stop.current = null;
        setBusy(false);
      }
    }
  }, [path, said]);

  useEffect(() => {
    const on = (e: Event) => {
      onOpenChange(true);
      const q = (e as CustomEvent<string>).detail;
      if (stop.current) setDraft(q);
      else ask(q);
    };
    addEventListener("ask-assistant", on);
    return () => removeEventListener("ask-assistant", on);
  }, [ask, onOpenChange]);

  /* keep the newest question at the top, so its answer reads from the start */
  const last = said.at(-1);
  useEffect(() => {
    const l = list.current;
    const el = l?.querySelector<HTMLElement>("[data-last]");
    if (l && el) l.scrollTo({ top: el.offsetTop - 16, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [last?.id, last?.a, open]);

  const send = () => {
    if (busy || !draft.trim()) return;
    ask(draft);
    setDraft("");
  };
  const clear = () => {
    stop.current?.abort();
    stop.current = null;
    setBusy(false);
    setSaid([]);
    box.current?.focus();
  };
  const round = "grid size-11 flex-none place-items-center rounded-full transition-colors duration-200";
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <Dialog.Portal>
        <Dialog.Content
          data-tab={tab}
          aria-describedby={undefined}
          /* the page stays usable beside it */
          onInteractOutside={(e) => e.preventDefault()}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            /* on a phone the keyboard would cover the suggestions */
            if (matchMedia("(pointer: fine)").matches) box.current?.focus();
            else (e.currentTarget as HTMLElement).focus();
          }}
          className="frost fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-[45] flex h-[min(620px,82dvh)] flex-col overflow-hidden rounded-[30px] text-ink outline-none data-[state=open]:animate-[pop_.32s_var(--ease-soft)] md:right-5 md:bottom-5 md:left-auto md:h-[min(680px,calc(100dvh-120px))] md:w-[410px]"
        >
          <div className="flex items-center gap-1 py-2 pr-2 pl-6">
            <Dialog.Title className="grow text-[17px] font-semibold tracking-tight">Ask Kuro</Dialog.Title>
            {said.length > 0 && <button type="button" onClick={clear} className="min-h-11 rounded-full px-4 text-[15px] text-soft transition-colors duration-200 hover:text-ink">New chat</button>}
            <Dialog.Close aria-label="Close" className={`${round} hover:bg-ink/8`}><X size={19} strokeWidth={2.2} /></Dialog.Close>
          </div>

          <div ref={list} className="relative grow overflow-y-auto overscroll-contain border-t border-line px-6 py-5" aria-live="polite" aria-busy={busy}>
            {!said.length && (
              <>
                <p className="text-[17px] leading-snug">Ask about a term, a prompt or this page.</p>
                <ul className="mt-5 grid justify-items-start gap-2">
                  {startersFor(path, tab).map((s) => (
                    <li key={s}><button type="button" onClick={() => ask(s)} className="rounded-[20px] border border-ink/20 px-4 py-2.5 text-left text-[15px] leading-snug transition-colors duration-200 hover:border-ink">{s}</button></li>
                  ))}
                </ul>
              </>
            )}
            {said.map((x) => (
              <article key={x.id} data-last={x === last ? "" : undefined} className="mb-8 last:mb-0 last:min-h-full">
                <h3 className="text-[17px] leading-snug font-semibold [overflow-wrap:anywhere] whitespace-pre-wrap"><span className="sr-only">You asked: </span>{x.q}</h3>
                {x.a !== undefined ? <Answer text={x.a} links={x.links ?? {}} onGo={() => { if (innerWidth < 768) onOpenChange(false); }} />
                  : x.error ? (
                    <div className="mt-3 text-[16px] leading-normal text-soft">
                      <p>{x.error}</p>
                      {!busy && x === last && <button type="button" className="pill small mt-3" onClick={() => { setSaid((l) => l.filter((y) => y.id !== x.id)); ask(x.q); }}>Try again</button>}
                    </div>
                  ) : <p className="mt-3 animate-pulse text-[16px] text-soft">Thinking…</p>}
                {x.cut && <p className="mt-3 text-[15px] text-soft">This answer was cut short. Ask for the rest.</p>}
              </article>
            ))}
          </div>

          <form className="border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <div className="flex items-end gap-1 rounded-[26px] bg-paper p-1 ring-1 ring-ink/15 transition-shadow duration-200 focus-within:ring-2 focus-within:ring-accent">
              <textarea
                ref={box}
                rows={1}
                value={draft}
                maxLength={MAX}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }}
                placeholder="Your question"
                aria-label="Your question"
                className="field-sizing-content max-h-36 min-h-11 min-w-0 grow resize-none bg-transparent py-2.5 pl-4 text-[16px] leading-normal outline-none placeholder:text-soft"
              />
              {busy ? (
                <button type="button" aria-label="Stop" onClick={() => stop.current?.abort()} className={`${round} bg-accent text-on-accent`}><Square size={14} fill="currentColor" /></button>
              ) : (
                <button type="submit" aria-label="Send" disabled={!draft.trim()} className={`${round} bg-accent text-on-accent disabled:bg-ink/10 disabled:text-soft`}><ArrowUp size={19} strokeWidth={2.4} /></button>
              )}
            </div>
            <p className="px-3 pt-2.5 text-[13px] leading-snug text-soft">Your question, this chat and the prompt on this page go to Kuro. Answers can be wrong.</p>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Answer({ text, links, onGo }: { text: string; links: Notes; onGo: () => void }) {
  const line = (s: string) =>
    spans(s).map((p, i) => {
      if (p.t === "code") return <code key={i} className="rounded-md bg-ink/8 px-1.5 py-0.5 font-mono text-[0.88em]">{p.s}</code>;
      if (p.t === "text") return p.s;
      const note = Object.hasOwn(links, p.s) ? links[p.s] : undefined;
      return note?.[2] ? <Link key={i} href={note[2]} onClick={onGo} className="font-semibold text-accent underline decoration-1 underline-offset-4" {...noteProps(note)}>{p.s}</Link> : <strong key={i} className="font-semibold">{p.s}</strong>;
    });
  return (
    <div className="mt-3 grid grid-cols-[minmax(0,1fr)] gap-3 text-[16px] leading-[1.55] [overflow-wrap:anywhere]">
      {blocks(text).map((b, i) => {
        if (b.t === "list") {
          const items = b.items.map((s, n) => <li key={n} className="pl-1">{line(s)}</li>);
          return b.from === undefined ? <ul key={i} className="grid list-disc gap-1.5 pl-5">{items}</ul> : <ol key={i} start={b.from} className="grid list-decimal gap-1.5 pl-5">{items}</ol>;
        }
        if (b.t === "head") return <h4 key={i} className="mt-1 font-semibold">{line(b.s)}</h4>;
        if (b.t === "p") return <p key={i} className="whitespace-pre-line">{line(b.s)}</p>;
        return (
          <div key={i} className="rounded-[20px] bg-ink/6 p-4">
            <pre tabIndex={0} className="max-h-80 overflow-auto font-mono text-[14px] leading-relaxed whitespace-pre-wrap">{b.s}</pre>
            <Copy label="Copy" className="pill small mt-3" get={() => b.s} />
          </div>
        );
      })}
    </div>
  );
}
