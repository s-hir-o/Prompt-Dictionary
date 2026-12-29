"use client";
import { useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ComponentProps } from "react";
import { motion } from "motion/react";

/*
  Glass that bends what is behind it.
  A small image tells the browser how far to shift each pixel: nothing in the middle, more and
  more towards the rounded edge, always pulling from the inside like a thick piece of glass.
  The middle is fogged so words on top stay readable. Browsers that can't bend a backdrop
  (Safari, Firefox) get the same shape with plain frosted glass.
*/
interface Lens {
  w: number;
  h: number;
  map: string;
  fog: string;
}
const cache = new Map<string, Lens>();

function makeLens(w: number, h: number, radius: number, edge: number): Lens {
  const id = [w, h, radius, edge].join();
  const hit = cache.get(id);
  if (hit) return hit;
  const canvas = () => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d")!;
    const img = x.createImageData(w, h);
    return { d: img.data, url: () => (x.putImageData(img, 0, 0), c.toDataURL()) };
  };
  const shift = canvas();
  const mist = canvas();
  const r = Math.min(radius, w / 2, h / 2);
  for (let y = 0, o = 0; y < h; y++)
    for (let x = 0; x < w; x++, o += 4) {
      /* distance in from the edge, and the direction pointing out of it */
      const cx = x + 0.5 - w / 2;
      const cy = y + 0.5 - h / 2;
      const qx = Math.abs(cx) - (w / 2 - r);
      const qy = Math.abs(cy) - (h / 2 - r);
      let inside: number;
      let nx = 0;
      let ny = 0;
      if (qx > 0 && qy > 0) {
        const l = Math.sqrt(qx * qx + qy * qy) || 1;
        inside = r - l;
        nx = (Math.sign(cx) * qx) / l;
        ny = (Math.sign(cy) * qy) / l;
      } else if (qx > qy) {
        inside = r - qx;
        nx = Math.sign(cx);
      } else {
        inside = r - qy;
        ny = Math.sign(cy);
      }
      const m = Math.max(0, 1 - Math.max(0, inside) / edge) ** 2;
      shift.d[o] = 127.5 - nx * m * 127.5;
      shift.d[o + 1] = 127.5 - ny * m * 127.5;
      shift.d[o + 2] = 128;
      shift.d[o + 3] = 255;
      const t = Math.min(1, Math.max(0, (inside - edge * 0.18) / (edge * 0.75)));
      mist.d[o + 3] = 255 * t * t * (3 - 2 * t);
    }
  const map = shift.url();
  const fog = mist.url();
  const lens = { w, h, map, fog };
  if (cache.size > 40) cache.delete(cache.keys().next().value!);
  cache.set(id, lens);
  return lens;
}

const canBend = () => "chrome" in window || /Chrom(e|ium)\//.test(navigator.userAgent);
const useCanBend = () => useSyncExternalStore(() => () => {}, canBend, () => false);

type Props = ComponentProps<typeof motion.div> & { radius: number; edge?: number; bend?: number; fog?: number; later?: boolean };
/* `later`: frosted at first, bent once the page has finished loading */
export function Glass({ ref, radius, edge = 18, bend = 22, fog = 7, later = false, className = "", style, children, ...rest }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const id = `lens${useId().replace(/\W/g, "")}`;
  const [lens, setLens] = useState<Lens>();
  const bends = useCanBend();
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !bends) return;
    const fit = () => {
      const w = Math.round(el.offsetWidth);
      const h = Math.round(el.offsetHeight);
      if (w && h) setLens(makeLens(w, h, radius, edge));
    };
    const ro = new ResizeObserver(fit);
    const start = () => {
      fit();
      ro.observe(el);
    };
    /* every browser that bends has requestIdleCallback */
    const idle = later ? requestIdleCallback(start, { timeout: 1500 }) : 0;
    if (!later) start();
    return () => {
      if (idle) cancelIdleCallback(idle);
      ro.disconnect();
    };
  }, [bends, radius, edge, later]);
  return (
    <motion.div
      ref={(el) => {
        box.current = el;
        if (typeof ref === "function") return ref(el);
        if (ref) ref.current = el;
      }}
      className={`glass ${className}`}
      style={{ borderRadius: radius, ...(lens && { backdropFilter: `url(#${id}) saturate(1.5)` }), ...style }}
      {...rest}
    >
      {lens && (
        <svg aria-hidden width="0" height="0" className="absolute">
          <filter id={id} x="0" y="0" width={lens.w} height={lens.h} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feImage href={lens.map} x="0" y="0" width={lens.w} height={lens.h} preserveAspectRatio="none" result="map" />
            <feImage href={lens.fog} x="0" y="0" width={lens.w} height={lens.h} preserveAspectRatio="none" result="mask" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="0.35" result="clear" />
            <feDisplacementMap in="clear" in2="map" scale={bend * 2} xChannelSelector="R" yChannelSelector="G" result="bent" />
            <feGaussianBlur in="SourceGraphic" stdDeviation={fog} edgeMode="duplicate" result="soft" />
            <feComposite in="soft" in2="mask" operator="in" result="core" />
            <feMerge>
              <feMergeNode in="bent" />
              <feMergeNode in="core" />
            </feMerge>
          </filter>
        </svg>
      )}
      {children as React.ReactNode}
    </motion.div>
  );
}
