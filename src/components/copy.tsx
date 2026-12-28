"use client";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check } from "lucide-react";

async function toClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const x = document.createElement("textarea");
    x.value = text;
    x.style.cssText = "position:fixed;opacity:0";
    document.body.append(x);
    x.select();
    const ok = document.execCommand("copy");
    x.remove();
    return ok;
  }
}

export function Copy({ get, label = "Copy", className = "pill", name }: { get: () => string | Promise<string>; label?: string; className?: string; name?: string }) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef(0);
  const text = state === "idle" ? label : state === "done" ? "Copied" : "Couldn't copy";
  return (
    <button
      type="button"
      className={className}
      aria-label={state === "idle" ? name : undefined}
      onClick={async () => {
        setState((await toClipboard(await get())) ? "done" : "failed");
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setState("idle"), 1600);
      }}
    >
      {/* the button keeps its width while the word changes */}
      <span className="grid" aria-live="polite">
        <span aria-hidden className="invisible col-start-1 row-start-1">{label}</span>
        <AnimatePresence initial={false}>
          <motion.span
            key={state}
            className="col-start-1 row-start-1 flex items-center justify-center gap-1.5"
            initial={{ opacity: 0, y: 7 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -7 }}
            transition={{ duration: 0.2 }}
          >
            {state === "done" && <Check size={16} strokeWidth={2.6} />}
            {text}
          </motion.span>
        </AnimatePresence>
      </span>
    </button>
  );
}
