"use client";
import { useId } from "react";
import { motion } from "motion/react";

/* iOS-style choice with a thumb that slides to the one you pick */
export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; name: string }[]; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full rounded-full bg-tint p-1 max-sm:w-full">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" aria-pressed={on} onClick={() => onChange(o.value)} className={`relative min-h-10 rounded-full px-4 text-[15px] leading-tight transition-colors duration-300 max-sm:grow max-sm:px-2 max-sm:text-[14px] ${on ? "font-medium text-ink" : "text-soft hover:text-ink"}`}>
            {on && <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-thumb shadow-[0_1px_2px_rgb(20_6_12/.12),0_3px_10px_-2px_rgb(20_6_12/.16)]" transition={{ type: "spring", stiffness: 480, damping: 40 }} />}
            <span className="relative">{o.name}</span>
          </button>
        );
      })}
    </div>
  );
}
