import { GROUPS as groups, LABS } from "./labs";

export type Control =
  | { k: string; label: string; type: "pick"; opts: string[]; val: string }
  | { k: string; label: string; type: "range"; min: number; max: number; step: number; val: number }
  | { k: string; label: string; type: "check"; val: boolean }
  | { k: string; label: string; type: "colour"; val: string }
  | { k: string; label: string; type: "button" }
  | { k: "seed"; type: "seed"; val: number };
export type Values = Record<string, string | number | boolean>;
export interface Demo {
  id: string;
  group: string;
  name: string;
  note: string;
  terms: string[];
  ctl: Control[];
  anim?: boolean;
  drag?: boolean;
  init?: (s: Record<string, [number, number][]>) => void;
  press?: (s: Record<string, [number, number][]>) => void;
  draw: (g: { x: CanvasRenderingContext2D; W: number; H: number; v: Values; s: Record<string, [number, number][]>; t: number }) => string;
}
export const DEMOS = LABS as unknown as Demo[];
export const GROUPS = groups as string[];
export const demoSlug = (id: string) => id.replace(":", "-");
