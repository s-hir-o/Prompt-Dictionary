"use client";
import type { Tab } from "@/lib/data";
import { getState, set, useStore } from "@/lib/store";
import { Copy } from "./copy";

const FIELDS = [["goal", "Goal", "What do you want?"], ["context", "Context", "What does it have to fit into?"], ["technique", "Technique", "Which method should it use?"], ["limits", "Limits", "What must it stay within?"], ["check", "Check", "How will you know it works?"]] as const;
export const EXAMPLE: Record<Tab, Record<string, string>> = {
  game: {
    goal: "Write a height fog shader that sits in valleys and thins out above 20 m.",
    context: "Unity 6, URP, forward rendering, outdoor scene with one directional light.",
    technique: "Beer-Lambert falloff, ray march 32 steps, jitter the start with blue noise.",
    limits: "Under 1.5 ms at 1080p on a mid-range GPU, because the scene is already near its budget. No third-party packages.",
    check: "Add a debug view of fog density, and tell me what I should see if it works.",
  },
  sde: {
    goal: "Write an endpoint that lists a customer’s orders, newest first, 20 per page.",
    context: "Node.js with TypeScript and PostgreSQL. The orders table has about 2 million rows.",
    technique: "Keyset pagination with an index on customer and date.",
    limits: "Under 100 ms per request. Customers must only see their own orders.",
    check: "Give me tests for an empty list, the last page and a request for someone else’s orders.",
  },
  ee: {
    goal: "Design a 12 V to 3.3 V, 2 A supply for a sensor board.",
    context: "KiCad, four-layer board, 60 x 40 mm, in a closed plastic case at up to 50 degrees.",
    technique: "A buck converter with the switches built in, laid out like the maker’s evaluation board.",
    limits: "Under 30 mV of ripple, above 88% efficiency at 1 A, and only parts with a second source.",
    check: "Give me the simulation to run, the values to expect, and five things to measure on the first board.",
  },
  arch: {
    goal: "Draw a ground floor plan and one section for a small two-storey house.",
    context: "Revit, metric, flat 12 x 20 m site with the street on the south side.",
    technique: "Set grids and levels first, then model walls and floors, and cut both drawings from the model.",
    limits: "120 square metres in total, step-free entrance, and a stair that meets the local code.",
    check: "Give me a room schedule with areas, and a checklist showing that plan, section and schedule agree.",
  },
};

export function WriteForm({ tab }: { tab: Tab }) {
  const v = useStore((s) => s.own[tab]) ?? EXAMPLE[tab];
  const put = (o: Record<string, string>) => set({ own: { ...getState().own, [tab]: o } });
  const filled = FIELDS.filter(([k]) => v[k]?.trim());
  const text = filled.map(([k, name]) => `${name}: ${v[k].trim()}`).join("\n\n");
  return (
    <div className="rise grid gap-x-16 gap-y-12 pb-14 lg:grid-cols-2">
      <form onSubmit={(e) => e.preventDefault()} className="grid gap-6">
        {FIELDS.map(([k, name, ask]) => (
          <label key={k} className="grid gap-1.5">
            <span className="text-[17px] font-semibold">{name}</span>
            <span className="text-[15px] text-soft">{ask}</span>
            <textarea rows={2} value={v[k] ?? ""} onChange={(e) => put({ ...v, [k]: e.target.value })} className="mt-1 field-sizing-content min-h-20 w-full resize-none rounded-3xl bg-tint px-5 py-4 text-[17px] leading-normal outline-none ring-accent transition-shadow duration-200 focus:ring-2" />
          </label>
        ))}
      </form>
      <div className="self-start lg:sticky lg:top-28">
        <h2 className="text-[21px] font-semibold tracking-tight">Your prompt</h2>
        <p className="mt-4 text-[clamp(18px,1.5vw,21px)] leading-[1.6] whitespace-pre-wrap [overflow-wrap:anywhere]">{text || "Fill in a part to start."}</p>
        <div className="mt-7 flex gap-2">
          <Copy label="Copy prompt" className="pill main" get={() => text} />
          <button type="button" className="pill" onClick={() => put({})}>Clear all</button>
        </div>
      </div>
    </div>
  );
}
