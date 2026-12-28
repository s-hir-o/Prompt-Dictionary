"use client";

import { useRef, useSyncExternalStore } from "react";
import { GROUPS, PAIRS } from "./data";
import { Viewer } from "./viewer";
import s from "./compare.module.css";

const FIRST = GROUPS[0].items[0];

const watch = (run: () => void) => {
  window.addEventListener("hashchange", run);
  return () => window.removeEventListener("hashchange", run);
};
const current = () => {
  const id = window.location.hash.slice(1);
  return id in PAIRS ? id : FIRST;
};

/** Every setting in a list, one picture pair at a time, so only that pair downloads. */
export function Gallery() {
  const id = useSyncExternalStore(watch, current, () => FIRST);
  const stage = useRef<HTMLDivElement>(null);
  const pair = PAIRS[id];

  return (
    <div className={s.gallery}>
      <nav className={s.list} aria-label="Settings">
        {GROUPS.map((g) => (
          <details key={g.name} open={g.items.includes(id) || undefined}>
            <summary>
              {g.name} <span>{g.items.length}</span>
            </summary>
            <ul>
              {g.items.map((item) => (
                <li key={item}>
                  <a
                    href={`#${item}`}
                    aria-current={item === id ? "true" : undefined}
                    onClick={() => stage.current?.scrollIntoView({ block: "nearest" })}
                  >
                    {PAIRS[item].setting}
                    <span>{PAIRS[item].game}</span>
                  </a>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </nav>
      <div ref={stage} className={s.main} aria-live="polite">
        <h2>{pair.setting}</h2>
        <Viewer key={id} pair={pair} />
      </div>
    </div>
  );
}
