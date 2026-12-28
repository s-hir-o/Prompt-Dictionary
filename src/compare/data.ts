import raw from "./comparisons.json";

export type Side = [label: string, url: string];

export type Pair = {
  game: string;
  setting: string;
  before: Side;
  after: Side;
  /** What to look for, in one or two sentences. */
  look: string;
  credit: string;
  source: string;
  /** Width divided by height. Missing when the two pictures differ in size. */
  ratio?: number;
  /** Centre of the area that changes most, from 0 to 1. */
  focus?: [x: number, y: number];
  /** Zoom to start at when the change is hard to see at full size. */
  zoom?: number;
  /** Shown next to each other instead of under a divider. */
  side?: boolean;
  /** One picture or clip that already holds both halves. */
  single?: boolean;
  /** Two versions to compare, neither of them the "before". */
  plain?: boolean;
  video?: boolean;
};

export type TermEntry = {
  /** `related` marks a close relative rather than the exact technique. */
  pairs: { id: string; related?: boolean }[];
  note?: string;
};

export type Group = { name: string; items: string[] };

const data = raw as unknown as {
  pairs: Record<string, Pair>;
  groups: Group[];
  terms: Record<string, TermEntry>;
};

export const PAIRS = data.pairs;
export const GROUPS = data.groups;
export const TERMS = data.terms;
