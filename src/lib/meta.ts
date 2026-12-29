import type { Metadata } from "next";

export const NAME = "Prompt dictionary";
export const ABOUT = "Look up a term from game development, software, electronics or architecture, see what it means, and copy a ready prompt.";
/* the live address, with the folder it sits in; the deploy workflow sets it */
export const SITE_URL = (process.env.SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
export const abs = (path: string) => `${SITE_URL}${path.replace(/\/+$/, "")}/`;

/* `main` is the one address search engines should keep when the same page exists in several fields */
export function meta({ title, description, path, main = path, index = true }: { title?: string; description: string; path: string; main?: string; index?: boolean }): Metadata {
  const image = { url: `${SITE_URL}/og.png`, width: 1200, height: 630, alt: NAME };
  return {
    ...(title && { title }),
    description,
    alternates: { canonical: abs(main) },
    openGraph: { type: "website", siteName: NAME, locale: "en_GB", title: title ?? NAME, description, url: abs(main), images: [image] },
    twitter: { card: "summary_large_image", title: title ?? NAME, description, images: [image.url] },
    ...(!index && { robots: { index: false, follow: true } }),
  };
}

/* facts for search engines, in their own format */
export const jsonLd = (data: object) => ({ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") });
