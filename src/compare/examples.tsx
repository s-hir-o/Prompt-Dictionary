"use client";
import { useState } from "react";
import type { Pair } from "./data";
import { Viewer } from "./viewer";

/* One pair at a time, with a button for each when there are several. */
export function Examples({ pairs }: { pairs: (Pair & { id: string })[] }) {
  const [index, setIndex] = useState(0);
  const pair = pairs[index];
  return (
    <>
      {pairs.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Choose an example">
          {pairs.map((p, i) => (
            <button key={p.id} type="button" className="pill small" aria-pressed={i === index} onClick={() => setIndex(i)}>
              {p.setting}
            </button>
          ))}
        </div>
      )}
      <Viewer key={pair.id} pair={pair} />
    </>
  );
}
