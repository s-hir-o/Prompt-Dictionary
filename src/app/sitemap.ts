import type { MetadataRoute } from "next";
import { ITEMS, TAB_KEYS, TOPICS, homeOf, hrefOf, topicsOf } from "@/lib/data";
import { DEMOS, demoSlug } from "@/lib/demos";
import { abs } from "@/lib/meta";

export const dynamic = "force-static";
/* every page once; shared topics are listed under the first field only */
export default function sitemap(): MetadataRoute.Sitemap {
  const shared = new Set(TOPICS.filter((t) => t.kind === "any").map((t) => t.slug));
  return [
    ...TAB_KEYS.flatMap((tab, n) => [`/${tab}`, ...topicsOf(tab).filter((t) => !n || !shared.has(t.slug)).map((t) => `/${tab}/${t.slug}`), `/${tab}/confused`, `/${tab}/write`]),
    ...ITEMS.map((i) => hrefOf(i, homeOf(i, "game"))),
    ...DEMOS.map((d) => `/game/demos/${demoSlug(d.id)}`),
    "/compare",
    "/about",
    "/privacy",
  ].map((path) => ({ url: abs(path) }));
}
