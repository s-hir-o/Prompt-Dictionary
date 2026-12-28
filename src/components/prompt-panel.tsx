"use client";
import { useEffect, useRef } from "react";
import { Check, Plus } from "lucide-react";
import type { Item } from "@/lib/data";
import type { Note, Notes } from "@/lib/notes";
import { CHOICES, NONE, STYLES, extras, nativeKey, nativeOf, nativeOptions, parts, promptText, stop, tailParts, type Extra, type Key, type Part, type Style } from "@/lib/prompt";
import { editBlank, pickChoice, resetPrompt, set, toggleAdded, togglePicked, toggleSaved, useStore } from "@/lib/store";
import { Copy } from "./copy";
import { Marked, noteProps } from "./marked";
import { Pick } from "./pick";
import { Segmented } from "./segmented";
import { Section } from "./section";

const useAdded = (slug: string) => useStore((s) => s.added[slug]) ?? NONE;

/* an editable piece of the prompt; clearing it brings the example back */
function Blank({ id, def }: { id: string; def: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const val = useStore((s) => s.edits[id]) ?? def;
  useEffect(() => {
    if (el.current && document.activeElement !== el.current && el.current.textContent !== val) el.current.textContent = val;
  }, [val]);
  return (
    <span
      ref={el}
      className="mark"
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      suppressHydrationWarning
      role="textbox"
      aria-label="Your detail"
      spellCheck={false}
      onInput={(e) => {
        const v = e.currentTarget.innerText.replace(/\n$/, "");
        editBlank(id, !v.trim() || v === def ? null : v);
      }}
      onBlur={(e) => { if (!e.currentTarget.innerText.trim()) e.currentTarget.textContent = def; }}
      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.blur(); } }}
    >
      {def}
    </span>
  );
}

function Choice({ k, options }: { k: Key; options?: readonly string[] }) {
  const value = useStore((s) => s.stack[k]);
  return <Pick label={CHOICES[k].label} value={value} options={options ?? CHOICES[k].options} onChange={(v) => pickChoice(k, v)} />;
}

const Parts = ({ list, notes }: { list: Part[]; notes: Notes }) =>
  list.map((p, i) =>
    p.t === "text" ? <Marked key={i} text={p.s} notes={notes} /> : p.t === "pick" ? <Choice key={i} k={p.k} /> : <Blank key={p.key + p.def} id={p.key} def={p.def} />,
  );

export function PromptPanel({ item, notes, words }: { item: Item; notes: Notes; words: (Note | null)[] }) {
  const stack = useStore((s) => s.stack);
  const style = useStore((s) => s.style);
  const edits = useStore((s) => s.edits);
  const saved = useStore((s) => s.saved.includes(item.slug));
  const picked = useStore((s) => s.picked.includes(item.slug));
  const added = useAdded(item.slug);
  const more = extras(item, stack, added);
  const tail = tailParts(item, style);
  const native = nativeOf(item, stack);
  const tips: [Extra, React.ReactNode, string, string | undefined][] = [
    ["shortcut", "Quick tip", "Quick tip", item.shortcut],
    ["studio", "Professional method", "Professional method", item.studio],
    ["pitfall", "Common mistake", "Common mistake", item.pitfall],
  ];
  if (item.native) {
    const k = nativeKey(item);
    tips.push(["native", <>Built into <Choice key="n" k={k} options={nativeOptions(item, stack)} /></>, `Built into ${stack[k]}`, native && stop(native)]);
  }
  return (
    <>
      <Section title="Prompt" hint="Change anything highlighted, then copy.">
        <div className="max-w-[60ch] text-[clamp(19px,1.75vw,25px)] leading-[1.62] tracking-[-0.008em] whitespace-pre-wrap [overflow-wrap:anywhere]">
          <Parts list={parts(item, stack)} notes={notes} />
          {more.map((m) => <p key={m} className="mt-[1em] animate-[fade_.4s]">{m}</p>)}
          {tail.length > 0 && <p key={style} className="mt-[1em] animate-[fade_.4s]"><Parts list={tail} notes={notes} /></p>}
        </div>
        <div className="mt-9 flex flex-wrap items-center gap-2">
          <Copy label="Copy prompt" className="pill main" get={() => promptText(item, { stack, style, edits }, added)} />
          <button type="button" className="pill" aria-pressed={saved} onClick={() => toggleSaved(item.slug)}>{saved ? "Saved" : "Save"}</button>
          <button type="button" className="pill" aria-pressed={picked} onClick={() => togglePicked(item.slug)}>{picked ? "Added" : "Combine"}</button>
          <button type="button" className="pill" onClick={() => resetPrompt(item.slug, item.term)}>Reset</button>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Segmented<Style> label="Prompt style" value={style} onChange={(v) => set({ style: v })} options={(Object.keys(STYLES) as Style[]).map((k) => ({ value: k, name: STYLES[k].name }))} />
          <p key={style} className="animate-[fade_.4s] text-[15px] text-soft">{STYLES[style].hint}</p>
        </div>
      </Section>
      <Section title="Tips" i={1}>
        <div className={`grid gap-x-10 gap-y-10 ${tips.length === 4 ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
          {tips.map(([k, head, name, text]) => (
            <div key={k} className="flex flex-col items-start">
              <h3 className="text-[17px] font-semibold">{head}</h3>
              <p className="mt-2.5 mb-5 max-w-[46ch] text-[17px] leading-[1.55]">{text ? <Marked text={text} notes={notes} /> : `Nothing listed for ${stack[nativeKey(item)]}.`}</p>
              {text && <AddButton on={added.use.includes(k)} name={name} onClick={() => toggleAdded(item.slug, "use", k)} />}
            </div>
          ))}
        </div>
      </Section>
      <Section title="Related words" hint={<><span className="pointer-coarse:hidden">Point at one to see what it means. Click to add it to the prompt.</span><span className="hidden pointer-coarse:inline">Tap one to see what it means and add it to the prompt.</span></>} i={2}>
        <ul className="flex flex-wrap gap-2">
          {item.words.map((w, i) => (
            <li key={w}>
              <button type="button" className="pill" aria-pressed={added.words.includes(w)} onClick={() => toggleAdded(item.slug, "words", w)} {...noteProps(words[i] ?? undefined)}>{w}</button>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

const AddButton = ({ on, name, onClick }: { on: boolean; name: string; onClick: () => void }) => (
  <button type="button" className="pill small mt-auto" aria-pressed={on} aria-label={`Add to prompt: ${name}`} onClick={onClick}>
    {on ? <Check size={15} strokeWidth={2.6} /> : <Plus size={15} strokeWidth={2.4} />}
    {on ? "Added" : "Add to prompt"}
  </button>
);
