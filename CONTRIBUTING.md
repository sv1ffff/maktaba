# Contributing to Maktaba

Thanks for looking. A few things keep this project healthy.

## Ground rules

- **No book files.** Never add a PDF, EPUB or full text of a book to this repository. Downloads link to the
  source; the reader fetches public-domain texts at request time.
- **Only real sources.** Metadata comes from Open Library, Google Books, Gutendex/Gutenberg or the Internet
  Archive. No scraped catalogues, no sites that disallow crawling.
- **Respect `robots.txt`** and each source's terms of use, rate limits included.

## Working on the code

1. Fork, then branch: `git checkout -b feat/short-name`.
2. `npm install && npm run dev`.
3. Keep the design system: use the CSS variables in `app/globals.css` (paper, ink, green, brass, Amiri/Kufi)
   instead of new colours or fonts.
4. Arabic is the default language and direction. Any new string goes in `lib/i18n.ts` for both `ar` and `en`.
5. Run `npm run build` before opening a pull request.
6. Open a PR against `main` with what changed and why, plus a screenshot for anything visual.

## Commit messages

Plain and specific: `reader: keep scroll position between pages`, `search: cache empty results for 10m`.

## Reporting a bug

Include the URL, what you expected, what happened, and the browser. For a wrong book record, name the source
(Open Library / Google Books / Gutenberg / Archive) so it can be reported upstream.
