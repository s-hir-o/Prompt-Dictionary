import type { NextConfig } from "next";

/*
  `next build` makes plain files in out/ for GitHub Pages.
  Dev, and a build with SITE_SERVER=1, also run the assistant's route (route.server.ts), which needs a server.
*/
const server = process.env.NODE_ENV !== "production" || process.env.SITE_SERVER === "1";

const nextConfig: NextConfig = {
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
