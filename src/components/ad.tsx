"use client";
import { useEffect, useRef } from "react";
import { ADSENSE, AD_SLOT } from "@/lib/site";

declare global {
  interface Window {
    adsbygoogle?: object[];
  }
}

/*
  One quiet ad, well away from buttons and links. Google allows only "Advertisements" or "Sponsored links" as its label.
  Leave it off pages that show other companies' pictures, tools, and pages with little to read.
*/
export function Ad() {
  const box = useRef<HTMLModElement>(null);
  const asked = useRef(false);
  useEffect(() => {
    if (!box.current || asked.current) return;
    asked.current = true;
    /* views while testing must not count */
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) box.current.dataset.adtest = "on";
    try {
      (window.adsbygoogle ??= []).push({});
    } catch {}
  }, []);
  if (!ADSENSE || !AD_SLOT) return null;
  return (
    <aside aria-label="Advertisements" className="ad border-t border-line py-14">
      <p className="mb-3 text-[13px] text-soft">Advertisements</p>
      <ins ref={box} className="adsbygoogle block min-h-[250px] overflow-hidden rounded-3xl bg-tint" data-ad-client={ADSENSE} data-ad-slot={AD_SLOT} data-ad-format="auto" data-full-width-responsive="true" />
    </aside>
  );
}
