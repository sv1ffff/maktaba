# مكتبة · Maktaba

An Arabic/English reading library. One search across Open Library, Google Books, Project Gutenberg and the
Internet Archive; a page for every book; and a reader inside the site for public-domain texts.

**Live:** https://maktaba.saiff.cyou

## What it does

- **One search** by title, author or any word, across four real sources, merged and de-duplicated.
- **Book page**: cover, author (with Open Library bio), description, subjects, editions and translations,
  and read / download buttons.
- **Reader** in the site: Amiri + Noto Naskh Arabic self-hosted, font size, line spacing, page width,
  paper / sepia / night themes, keyboard paging and "continue from here" saved in the browser.
- **Home**: big search, reading charts, new arrivals, Arabic shelf, free full texts, and your own
  continue-reading strip.
- **No accounts**: favourites and reading lists live in the browser; a shared list is stored on D1 under an
  anonymous code and opened by link.

## Sources and the rule that matters

| Source | Used for |
| --- | --- |
| Open Library | works, authors, editions, covers, trending |
| Google Books | metadata, descriptions, covers, public-domain files |
| Gutendex / Project Gutenberg | full public-domain texts (read in-site) |
| Internet Archive | scanned public-domain books (embedded official reader) |

Gutenberg is read through its own OPDS feeds (`/ebooks/{id}.opds`, `/ebooks/search.opds/`) whenever Gutendex is
slow or down, so the source keeps working either way. Google Books is unkeyed by default; add a Pages
environment variable `GB_KEY` with a Google Books API key to lift the shared-IP quota.

**Maktaba hosts no book files.** Every download points at the source's own URL. Texts read inside the site
are public domain and are fetched from the source at request time, then held only in the edge cache.
No scraping of sites that disallow it; `robots.txt` and each source's terms are respected.

## Stack

Next.js 15 (App Router) + React 19 + TypeScript, built for Cloudflare Pages with `@cloudflare/next-on-pages`,
plus a D1 database for the search cache, shared lists and view counters. GSAP drives the entrance and
scroll motion. Styling is hand-written CSS with a small design system (paper / ink / bottle green / brass,
Amiri for display and reading, Noto Kufi Arabic for the interface).

```
app/
  page.tsx              home
  search/               search results
  section/[slug]/       genre pages
  book/[id]/            book page
  read/[id]/            reader
  saved/  lists/[code]/ favourites and shared lists
  about/
  api/search|book|home|text|lists   edge routes
lib/
  api.ts    the four sources, normalisation, merge, text extraction
  db.ts     D1 cache, lists, view counters
  client.ts browser storage (progress, favourites, reader prefs)
components/ UI, shelves, covers, reader
db/schema.sql
```

## Design plan

- **Paper, not glass.** Warm cream paper, ink text, one bottle-green accent and a brass rule. Hairline
  borders and print-like 1–2px radii instead of cards floating on gradients.
- **Books do the talking.** Covers are the only loud element: real shadows, a spine highlight, a shelf
  line under each row, and a typographic cover (Amiri, brass rule) when a source has no image.
- **Two voices.** Amiri for titles and reading; Noto Kufi Arabic for UI chrome, small and quiet.
- **RTL first, EN second.** Arabic is the default direction; the toggle switches the interface and the
  document direction without reloading.
- **Motion with a reason.** GSAP staggers the hero, fades shelves in on scroll, and animates the reader
  progress bar; nothing loops or bounces.

## Run locally

```bash
npm install
npm run dev          # http://localhost:3000
npm run pages:build  # Cloudflare Pages output
npm run deploy       # build + wrangler pages deploy
npm run db:apply     # apply db/schema.sql to the remote D1 database
```

Bindings (Pages project): D1 database `maktaba` as `DB`. Optional: `GB_KEY` for Google Books.

Deploys run on Cloudflare Pages from `main` (build command `npx @cloudflare/next-on-pages@1`, output
`.vercel/output/static`).

## Real test

See [`docs/TESTING.md`](docs/TESTING.md) for the search, book-page and reader checks run against the live
site, including a real Gutenberg text opened end to end in the reader.

## License

MIT © Saif Fikry
