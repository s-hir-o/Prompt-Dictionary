/* The fields, in the order the bar shows them. Kept apart from the entries so the bar stays small. */
export type Tab = "game" | "sde" | "ee" | "arch";
export type Kind = "game" | "app" | "ee" | "arch" | "any";

export const TABS: Record<Tab, { name: string; line: string; kind: Kind }> = {
  game: { name: "Game developer", line: "Make games run faster, look better and play better.", kind: "game" },
  sde: { name: "SDE", line: "Databases, front end and back end.", kind: "app" },
  ee: { name: "Electrical engineer", line: "Circuit analysis, PCB design and production.", kind: "ee" },
  arch: { name: "Architect", line: "2D drawings, 3D building models and automation.", kind: "arch" },
};
export const TAB_KEYS = Object.keys(TABS) as Tab[];
export const isTab = (t: string): t is Tab => Object.hasOwn(TABS, t);
/* the same page, with or without the / at the end */
export const samePage = (a: string, b: string) => a.replace(/\/$/, "") === b.replace(/\/$/, "");
/* the field a page address belongs to */
export const tabOf = (path: string): Tab => {
  const t = path.split("/")[1] ?? "";
  return isTab(t) ? t : "game";
};
