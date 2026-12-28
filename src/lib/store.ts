"use client";
import { useSyncExternalStore } from "react";
import { CHOICES, DEFAULT_STACK, NONE, choose, type Added, type Key, type Stack, type Style } from "./prompt";

/* One small store, kept in this browser. Current picks last until the tab closes. */
export interface State {
  stack: Stack;
  style: Style;
  edits: Record<string, string>;
  saved: string[];
  own: Record<string, Record<string, string>>;
  picked: string[];
  added: Record<string, Added>;
}
const START: State = { stack: DEFAULT_STACK, style: "build", edits: {}, saved: [], own: {}, picked: [], added: {} };
const NAME = "prompt-dictionary";

let state = START;
let ready = false;
const subs = new Set<() => void>();

function load() {
  ready = true;
  try {
    const old = JSON.parse(localStorage.getItem(NAME) ?? "{}") as Partial<State>;
    const stack = { ...DEFAULT_STACK };
    for (const k of Object.keys(CHOICES) as Key[]) {
      const v = old.stack?.[k];
      if (v && (CHOICES[k].options as readonly string[]).includes(v)) stack[k] = v;
    }
    const now = JSON.parse(sessionStorage.getItem(NAME) ?? "{}") as Partial<State>;
    state = { ...START, ...old, stack, picked: now.picked ?? [], added: now.added ?? {} };
  } catch {}
}
export function set(change: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof change === "function" ? change(state) : change) };
  try {
    const { stack, style, edits, saved, own, picked, added } = state;
    localStorage.setItem(NAME, JSON.stringify({ stack, style, edits, saved, own }));
    sessionStorage.setItem(NAME, JSON.stringify({ picked, added }));
  } catch {}
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  if (!ready) {
    load();
    queueMicrotask(() => subs.forEach((s) => s()));
  }
  subs.add(f);
  return () => void subs.delete(f);
};
export const getState = () => state;
export function useStore<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => pick(state), () => pick(START));
}

const flip = <T,>(l: T[], x: T) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
export const pickChoice = (k: Key, v: string) => set((s) => ({ stack: choose(s.stack, k, v) }));
export const toggleSaved = (slug: string) => set((s) => ({ saved: flip(s.saved, slug) }));
export const togglePicked = (slug: string) => set((s) => ({ picked: flip(s.picked, slug) }));
export const toggleAdded = <K extends keyof Added>(slug: string, k: K, v: Added[K][number]) =>
  set((s) => {
    const a = s.added[slug] ?? NONE;
    return { added: { ...s.added, [slug]: { ...a, [k]: flip(a[k] as string[], v) } } };
  });
export const editBlank = (key: string, v: string | null) =>
  set((s) => {
    const edits = { ...s.edits };
    if (v === null) delete edits[key];
    else edits[key] = v;
    return { edits };
  });
export const resetPrompt = (slug: string, term: string) =>
  set((s) => ({
    edits: Object.fromEntries(Object.entries(s.edits).filter(([k]) => !k.startsWith(`${term}|`))),
    added: { ...s.added, [slug]: NONE },
  }));
