import { ViewTransition } from "react";
import type { Tab } from "@/lib/data";
import { Go } from "./go";
import { PrivacyChoices } from "./privacy-choices";

/* Every page: a coloured top with the title, and a white sheet that slides up over it. */
export function Shell({ tab, crumbs = [], title, name, lead, top, children }: {
  tab: Tab;
  crumbs?: [name: string, href: string][];
  title: string;
  name?: string;
  lead?: React.ReactNode;
  top?: React.ReactNode;
  children: React.ReactNode;
}) {
  const long = title.length > 24;
  return (
    <div data-tab={tab} className="flex min-h-svh flex-col">
      {/* always on screen on both pages, so every page change fades */}
      <ViewTransition name="fade" share="auto" default="none"><span aria-hidden className="fixed top-0 left-0 size-px" /></ViewTransition>
      <header className="field pins">
        <div className="wrap flex flex-col pt-6 pb-20 md:pb-24">
          <Go href={`/${tab}`} className="self-start py-2 text-[17px] font-semibold tracking-tight">Prompt dictionary</Go>
          {top ?? (
            <div className="pt-[clamp(36px,8vh,92px)]">
              {crumbs.length > 0 && (
                <nav aria-label="Where you are" className="mb-3 flex flex-wrap gap-x-2.5 text-[15px] text-ivory/75">
                  {crumbs.map(([n, href], i) => (
                    <span key={href} className="flex items-center gap-2.5">
                      {i > 0 && <span aria-hidden>/</span>}
                      <Go href={href} className="py-1 transition-colors hover:text-ivory">{n}</Go>
                    </span>
                  ))}
                </nav>
              )}
              <h1 className={`display ${long ? "text-[clamp(36px,6vw,84px)]" : "text-[clamp(42px,7.6vw,112px)]"}`}>
                <Title name={name}>{title}</Title>
              </h1>
              {lead && <p className="rise mt-5 max-w-[44ch] text-[clamp(18px,1.9vw,26px)] leading-[1.4] text-ivory/85">{lead}</p>}
            </div>
          )}
        </div>
      </header>
      <main className="sheet grow">
        <div className="wrap pt-14 pb-10 md:pt-20">{children}</div>
        <footer className="wrap pb-32 md:pb-10">
          <div className="flex flex-wrap justify-between gap-x-10 gap-y-3 border-t border-line pt-6 text-[14px] text-soft">
            <p>Updated December 2026. Check version details against the official docs. Saved terms and edits stay in this browser.</p>
            <nav aria-label="About this site" className="flex flex-wrap gap-x-6">
              {[["About", "/about"], ["Privacy", "/privacy"]].map(([n, href]) => <Go key={href} href={href} className="py-1 underline decoration-line underline-offset-4 hover:decoration-current">{n}</Go>)}
              <PrivacyChoices />
            </nav>
          </div>
        </footer>
      </main>
    </div>
  );
}

/* text that travels to its place on the next page */
export function Title({ name = "page", children }: { name?: string; children: React.ReactNode }) {
  return (
    <ViewTransition name={name} share="title" default="none">
      <span className="inline-block">{children}</span>
    </ViewTransition>
  );
}
