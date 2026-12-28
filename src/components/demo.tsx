"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Shuffle } from "lucide-react";
import { DEMOS, type Control, type Values } from "@/lib/demos";
import { useFont } from "@/lib/labs";
import { Pick } from "./pick";

const setFont = useFont as (f: string) => void;

/* one live demo: its controls, the picture, and a sentence that says what you are seeing */
export function DemoStage({ id }: { id: string }) {
  const demo = DEMOS.find((d) => d.id === id)!;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [v, setV] = useState<Values>(() => Object.fromEntries(demo.ctl.map((c) => [c.k, "val" in c ? c.val : 0])));
  const [say, setSay] = useState("");
  const own = useMemo(() => { const s = {}; demo.init?.(s); return s as Record<string, [number, number][]>; }, [demo]);
  const now = useRef(v);
  const redraw = useRef(() => {});
  const start = useRef(0);

  useEffect(() => {
    now.current = v;
    start.current = performance.now();
    redraw.current();
  }, [v]);

  useEffect(() => {
    const el = canvas.current!;
    const x = el.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
    const moves = demo.anim && !still;
    let raf = 0;
    let dead = false;
    setFont(getComputedStyle(document.body).fontFamily);
    start.current = performance.now();
    const once = () => {
      const W = el.clientWidth;
      const H = el.clientHeight;
      if (!W || dead) return;
      const d = Math.min(2, devicePixelRatio || 1);
      if (el.width !== Math.round(W * d) || el.height !== Math.round(H * d)) {
        el.width = Math.round(W * d);
        el.height = Math.round(H * d);
      }
      x.setTransform(d, 0, 0, d, 0, 0);
      x.clearRect(0, 0, W, H);
      const t = still ? (typeof now.current.d === "number" ? now.current.d * 0.6 : 1500) : performance.now() - start.current;
      setSay(demo.draw({ x, W, H, v: now.current, s: own, t }));
    };
    const loop = () => { if (!dead) { once(); raf = requestAnimationFrame(loop); } };
    redraw.current = () => { if (!moves) { cancelAnimationFrame(raf); raf = requestAnimationFrame(once); } };
    const ro = new ResizeObserver(redraw.current);
    ro.observe(el);
    document.fonts?.ready.then(() => redraw.current());
    if (moves) loop();
    else once();

    let hit = -1;
    const at = (e: PointerEvent): [number, number] => { const b = el.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
    const down = (e: PointerEvent) => {
      const p = at(e);
      let best = 34;
      hit = -1;
      own.P.forEach((q, i) => { const d = Math.hypot((q[0] - p[0]) * el.clientWidth, (q[1] - p[1]) * el.clientHeight); if (d < best) { best = d; hit = i; } });
      if (hit >= 0) el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (hit < 0) return;
      const p = at(e);
      own.P[hit] = [Math.min(0.98, Math.max(0.02, p[0])), Math.min(0.96, Math.max(0.04, p[1]))];
      redraw.current();
    };
    const up = () => { hit = -1; };
    if (demo.drag) {
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
    }
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      redraw.current = () => {};
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [demo, own]);

  const put = (k: string, val: Values[string]) => setV((o) => ({ ...o, [k]: val }));
  const control = (c: Control) => {
    if (c.type === "pick") return <Field key={c.k} label={c.label}><Pick field label={c.label} value={String(v[c.k])} options={c.opts} onChange={(x) => put(c.k, x)} /></Field>;
    if (c.type === "range") {
      const val = Number(v[c.k]);
      return (
        <label key={c.k} className="grid gap-1 text-[15px] text-soft">
          <span>{c.label}: <output className="text-ink tabular-nums">{val}</output></span>
          <input type="range" min={c.min} max={c.max} step={c.step} value={val} onChange={(e) => put(c.k, Number(e.target.value))} style={{ "--at": `${((val - c.min) / (c.max - c.min)) * 100}%` } as React.CSSProperties} />
        </label>
      );
    }
    if (c.type === "check")
      return (
        <label key={c.k} className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
          <input type="checkbox" role="switch" className="peer sr-only" checked={Boolean(v[c.k])} onChange={(e) => put(c.k, e.target.checked)} />
          <span aria-hidden className="relative h-[30px] w-[50px] flex-none rounded-full bg-soft/35 transition-colors duration-300 peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent after:absolute after:top-[2px] after:left-[2px] after:size-[26px] after:rounded-full after:bg-white after:shadow-[0_2px_6px_rgb(0_0_0/.25)] after:transition-transform after:duration-300 after:ease-soft peer-checked:after:translate-x-5" />
          {c.label}
        </label>
      );
    if (c.type === "colour")
      return <label key={c.k} className="grid gap-1.5 text-[15px] text-soft">{c.label}<input type="color" value={String(v[c.k])} onChange={(e) => put(c.k, e.target.value)} className="h-11 w-full cursor-pointer rounded-2xl bg-tint p-1.5" /></label>;
    if (c.type === "seed") return <button key={c.k} type="button" className="pill" onClick={() => put("seed", (Number(v.seed) * 31 + 11) & 0xffff)}><Shuffle size={16} strokeWidth={2.2} />Shuffle</button>;
    return <button key={c.k} type="button" className="pill" onClick={() => { demo.press?.(own); redraw.current(); }}><Shuffle size={16} strokeWidth={2.2} />{c.label}</button>;
  };
  return (
    <div className="grid gap-6">
      <div className="grid items-end gap-x-7 gap-y-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr))]">{demo.ctl.map(control)}</div>
      <canvas ref={canvas} role="img" aria-label={demo.name} className={`block h-[clamp(300px,42vw,520px)] w-full rounded-3xl bg-[#1b171b] ${demo.drag ? "cursor-grab touch-none active:cursor-grabbing" : ""}`} />
      <p aria-live="polite" className="min-h-[3em] max-w-[62ch] text-[19px] leading-normal">{say}</p>
    </div>
  );
}

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <div className="grid gap-1.5 text-[15px] text-soft"><span aria-hidden>{label}</span><div className="text-ink">{children}</div></div>;
