import type { NextConfig } from "next";

/*
  `next build` makes plain files in out/ for GitHub Pages.
  Dev, and a build with SITE_SERVER=1, also run the assistant's route (route.server.ts), which needs a server.
*/
const server = process.env.NODE_ENV !== "production" || process.env.SITE_SERVER === "1";

/* only a server can send these; on GitHub Pages scripts/finish.mjs writes the content policy into each page */
const headers = [
  ["Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'"],
  ["X-Frame-Options", "DENY"],
  ["X-Content-Type-Options", "nosniff"],
  ["Referrer-Policy", "strict-origin-when-cross-origin"],
  ["Permissions-Policy", "camera=(), microphone=(), geolocation=()"],
  ["Strict-Transport-Security", "max-age=31536000"],
].map(([key, value]) => ({ key, value }));

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(server && process.env.NODE_ENV === "production" && { headers: async () => [{ source: "/:path*", headers }] }),
  output: server ? undefined : "export",
  pageExtensions: server ? ["server.ts", "tsx", "ts"] : ["tsx", "ts"],
  /* GitHub Pages opens a folder's index.html, so every address ends in / */
  trailingSlash: true,
  /* "/name" when the site lives at someone.github.io/name; the deploy workflow sets it */
  basePath: process.env.BASE_PATH || "",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
