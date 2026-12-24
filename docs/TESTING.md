# Testing — what was actually run

All checks below were run against the live deployment on 2026-12-24.

## API

| Check | Request | Result |
| --- | --- | --- |
| Home payload | `GET /api/home` | trending 18, new arrivals 18, Arabic shelf 18, free full texts 32 |
| Arabic search | `GET /api/search?q=مصر` | 38 merged results (Open Library 24, Internet Archive 16) |
| Book detail | `GET /api/book?id=pg:1342` | *Pride and Prejudice*, Austen, 2 download formats, `read: text` |
| Full text | `GET /api/text?id=pg:1342` | 728,264 characters returned from Project Gutenberg, Gutenberg header/footer stripped |

Google Books answers with **429 quota exceeded** from Cloudflare's shared egress IPs on an unkeyed
request. The source stays wired in and switches on as soon as a key is present: set the Pages
environment variable `GB_KEY` to a Google Books API key and the search route passes it through.

## Pages

| Page | Result |
| --- | --- |
| `/` | 200, `<html dir="rtl">`, Amiri renders, shelves fill from the API |
| `/search?q=…` | results list, source badges, filters (all / Arabic / English / full text) |
| `/book/pg:1342` | cover, author, description, editions, read + download + save |
| `/read/pg:1342` | text paginates, progress bar, settings (size, spacing, width, paper/sepia/night), progress saved in the browser |
| `/saved` | empty state, save and share list |
| `/about` | sources and the no-hosting rule |

## Mobile

Checked at 390×844 (iPhone viewport) after the overflow fix: no horizontal scroll, hero stacks,
shelves scroll sideways, header collapses to brand + saved + language.

## Notes

- Open Library rejects `q=*` ("query too short"), so the home shelves use real subject queries
  (`subject:fiction`, `subject:"arabic literature"`).
- Gutendex is slow to answer `sort=popular`; the home shelf falls back to `sort=descending` and then
  the default listing before giving up.
