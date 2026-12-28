import type { Metadata, Viewport } from "next";
import { Mona_Sans } from "next/font/google";
import { Suspense } from "react";
import { Bar } from "@/components/bar";
import { Explainer } from "@/components/explainer";
import { ABOUT, NAME, SITE_URL } from "@/lib/meta";
import { ADSENSE } from "@/lib/site";
import "./globals.css";

const mona = Mona_Sans({ variable: "--font-mona", subsets: ["latin", "latin-ext"], axes: ["wdth"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: NAME, template: `%s · ${NAME}` },
  description: ABOUT,
  ...(ADSENSE && { other: { "google-adsense-account": ADSENSE } }),
};
export const viewport: Viewport = { viewportFit: "cover", themeColor: "#140c10" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={mona.variable}>
      <body className="font-sans antialiased">
        {/* ads, and Google's own cookie message where the law asks for one */}
        {ADSENSE && <script async crossOrigin="anonymous" src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE}`} />}
        {children}
        <Suspense>
          <Bar />
          <Explainer />
        </Suspense>
      </body>
    </html>
  );
}
