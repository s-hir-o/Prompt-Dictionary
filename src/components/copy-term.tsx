"use client";
import { getState } from "@/lib/store";
import { Copy } from "./copy";

/* copies a prompt from a list; the entries load the first time it is used */
export const CopyTerm = ({ slug, term }: { slug: string; term: string }) => (
  <Copy
    name={`Copy the prompt for ${term}`}
    className="pill small"
    get={async () => {
      const [{ BY_SLUG }, { promptText }] = await Promise.all([import("@/lib/data"), import("@/lib/prompt")]);
      return promptText(BY_SLUG.get(slug)!, getState());
    }}
  />
);
