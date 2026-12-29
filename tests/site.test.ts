import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import site from "../site.json";
import sitemap from "@/app/sitemap";
import { ITEMS } from "@/lib/data";
import { ADSENSE, AD_SLOT } from "@/lib/site";

const src = path.join(import.meta.dirname, "../src");
const code = readdirSync(src, { recursive: true }).map(String).filter((f) => /\.tsx?$/.test(f)).map((f) => ({ f, s: readFileSync(path.join(src, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "") }));

/* in a static export these ask for a page's HTML instead of its data, and the click never finishes (Next 16.5) */
it("never preloads in full", () => {
  expect(code.filter(({ s }) => /prefetch=\{true\}|\sprefetch(?=[\s/>])|router\.prefetch\(|\? true : undefined\}/.test(s)).map(({ f }) => f)).toEqual([]);
});
it("lists every entry once in the sitemap", () => {
  const urls = sitemap().map((p) => p.url);
  expect(new Set(urls).size).toBe(urls.length);
  for (const i of ITEMS) expect(urls.filter((u) => u.endsWith(`/${i.topic}/${i.slug}/`))).toHaveLength(1);
});
it("reads site.json", () => {
  expect(Object.keys(site).sort()).toEqual(["adSlot", "adsense", "assistant", "contact"]);
  if (AD_SLOT) expect(ADSENSE).not.toBe("");
});
