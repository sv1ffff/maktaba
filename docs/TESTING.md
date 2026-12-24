# Testing — what was actually run

All checks below were run against the live site (https://maktaba.saiff.cyou) on 2026-12-24.

## API

| Check | Request | Result |
| --- | --- | --- |
| Home payload | `GET /api/home` | trending 18, new arrivals 18, Arabic shelf 18, free full texts 32 |
| Arabic search | `GET /api/search?q=شعر` | 40 merged results (Open Library 24, Internet Archive 16) |
| English search | `GET /api/search?q=poetry` | 40 merged results (Gutenberg 25, Open Library 24, Internet Archive 16) |
| Book detail | `GET /api/book?id=pg:1342` | *Pride and Prejudice*, Austen, `read: text`, 2 download formats |
| Full text | `GET /api/text?id=pg:1342` | 728,264 characters from Project Gutenberg, header/footer stripped |

### Source behaviour found while testing

- **Gutendex was unreachable** during the test window (connection timed out after 30 s). The Gutenberg
  source therefore falls back to Project Gutenberg's own OPDS feeds:
  `https://www.gutenberg.org/ebooks/{id}.opds` for a book and
  `https://www.gutenberg.org/ebooks/search.opds/?query=` for search. That fallback is what makes
  `pg:25` results appear in the English search above.
- **Google Books answers 429** (daily quota) from Cloudflare's shared egress IPs on an unkeyed request.
  The source stays wired in: set the Pages environment variable `GB_KEY` to a Google Books API key and
  the search route passes it through.
- **Open Library rejects `q=*`** ("query too short"), so the home shelves use real subject queries
  (`subject:fiction`, `subject:"arabic literature"`).

## Pages

| Page | Result |
| --- | --- |
| `/` | 200, `<html dir="rtl">`, Amiri renders, shelves fill from the API |
| `/search?q=poetry` | 40 rows, source badges, filters (all / Arabic / English / full text) |
| `/book/pg:1342` | cover, author, description (left-aligned for English), editions, read / download / save |
| `/read/pg:1342` | text paginates (319 pages), `dir="auto"` confirmed on paragraphs → computed `direction: ltr` for English, progress bar, settings panel, progress saved in the browser |
| `/saved` | empty state, save and share list (D1 anonymous code) |
| `/about` | sources and the no-hosting rule |

## Mobile

Checked at 390×844 (iPhone viewport). First pass had horizontal overflow: the hero grid column could not
shrink below its min-content (449 px inside a 354 px column). Fixed with `minmax(0, 1fr)` columns,
`min-width: 0` on the hero children and `width: 100%` on the search field. Re-measured in the browser:
`.hero`, `.hero-copy`, `.searchbar` and `.chips` are all 354 px at `scrollWidth = 390` — no overflow.

## Browser checks

Every page above was opened in a real browser session, not just fetched: desktop (1280×720) and mobile
(390×844) screenshots were captured and inspected for RTL correctness, clipped Arabic and broken covers.

## Reading in the site (no redirects)

| Case | What happens now |
| --- | --- |
| Gutenberg (`pg:`) | Our reader: Gutenberg markup stripped (`[Illustration…]`, `[_Copyright…]`, `^{}`, underscores, transcriber/proofreading credits), hard-wrapped lines reflowed into paragraphs (verse blocks keep their line breaks), starts at the title page / first chapter heading. |
| Internet Archive (`ia:`) | Our reader, fed by the item's OCR text (`*_djvu.txt`); the archive's own viewer is only a fallback when an item has no text. |
| Open Library with a scan (`ol:`) | The scan's archive id is resolved and its OCR text is read in our reader, same typography and settings. |
| Google Books (`gb:`) | Google's official embed player inside our reader page (`output=embed`), so the page never leaves maktaba.saiff.cyou. |
| Metadata-only record | No legal copy exists: no read button, just the source link. |

Verified live: `ia:amusementsinmath16713gut` opens as clean text (1 / 403 pages, no Gutenberg header,
verse preserved), `pg:1342` opens at the title page and `CHAPTER I` (1 / 298), and both keep the reader's
font, spacing and theme controls.

Book pages and text now try Gutenberg's OPDS feed first (about a second) instead of waiting on Gutendex's
timeout, so a cold book page opens quickly even when Gutendex is down.
