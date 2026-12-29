# Prompt dictionary

A dictionary of working terms with ready prompts, for game developers, software developers, electrical engineers and architects. Built with Next.js and published as plain files on GitHub Pages.

## Work on it

```bash
npm ci
npm run dev      # http://localhost:3000
npm run lint
npm test         # unit tests
npm run check    # entries and demo maths
npm run build    # the live site, in out/
```

## Publish it

Every push to `main` tests, builds and publishes the site through `.github/workflows/deploy.yml`. Two things are needed once:

1. This folder is the root of a public GitHub repository. Name it `<your-username>.github.io`, or connect your own domain. AdSense reads `ads.txt` and `robots.txt` only from the top of a domain, so a `name.github.io/something` address won't do for ads.
2. In the repository, Settings > Pages > Source is set to **GitHub Actions**.

## Settings

`site.json` holds four values. All are public, and an empty one switches its feature off.

| Name | What it is |
| --- | --- |
| `adsense` | Your AdSense publisher ID, `ca-pub-` and 16 digits. Adds the AdSense code, `ads.txt` and the ads part of the privacy page. |
| `adSlot` | The number of one responsive display ad unit. Until it is set, no ad space is shown. |
| `contact` | An email address to show on the About and Privacy pages. Without it, they link to the repository's issues. |
| `assistant` | The address of a server that runs the assistant, ending in `/api/ask/`. Without it, the Ask Kuro buttons are hidden. |

In AdSense, also create the European regulations message under Privacy & messaging. Google shows it by itself, and Cookie choices in the footer opens it again.

Ads are left off pages with other companies' pictures, the demos, the prompt form, Saved, About and Privacy. Leave Auto ads off, or exclude those pages there too.

## Assistant

The assistant needs a server, because its Kuro key must stay secret, so GitHub Pages can't run it. `npm run dev` includes it once `.env.local` holds `ASSISTANT_KURO_KEY`.

To have it on the live site, run this same project on a server with `npm run build` and `npm start`. Set `SITE_SERVER=1`, `ASSISTANT_KURO_KEY` and `ASSISTANT_SITE` there for both, then put that server's `/api/ask/` address in `site.json`. Limits per visitor and per day are counted in memory, so they start again when the server restarts.
