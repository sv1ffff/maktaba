import type { Book, BookDetail, Edition, Home } from './types';

const UA = { 'User-Agent': 'Maktaba/1.0 (reading library; https://maktaba.saiff.cyou)' };
const OL = 'https://openlibrary.org';
const GB = 'https://www.googleapis.com/books/v1/volumes';
const PG = 'https://gutendex.com';
const IA = 'https://archive.org';

async function jget<T>(url: string, ms = 8000): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: UA,
      signal: AbortSignal.timeout(ms),
      cf: { cacheTtl: 3600, cacheEverything: true },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function tget(url: string, ms = 12000): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: UA,
      signal: AbortSignal.timeout(ms),
      cf: { cacheTtl: 86400, cacheEverything: true },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

const year = (s?: string | number): number | undefined => {
  if (typeof s === 'number') return s;
  const m = String(s ?? '').match(/(\d{3,4})/);
  return m ? Number(m[1]) : undefined;
};

/* ------------------------------- Open Library ------------------------------ */

type OLDoc = {
  key: string;
  title: string;
  subtitle?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  language?: string[];
  subject?: string[];
  edition_count?: number;
  ebook_access?: string;
  ia?: string[];
  ratings_average?: number;
  public_scan_b?: boolean;
};

const OL_FIELDS =
  'key,title,subtitle,author_name,first_publish_year,cover_i,language,subject,edition_count,ebook_access,ia,ratings_average,public_scan_b';

export function olBook(d: OLDoc): Book {
  const olid = d.key?.replace('/works/', '');
  const iaId = d.ia?.[0];
  const isPublic = Boolean(d.public_scan_b) || d.ebook_access === 'public';
  return {
    id: `ol:${olid}`,
    source: 'ol',
    title: d.title,
    subtitle: d.subtitle,
    authors: d.author_name ?? [],
    year: d.first_publish_year,
    cover: d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg` : undefined,
    languages: d.language?.slice(0, 6),
    subjects: d.subject?.slice(0, 10),
    sourceUrl: `${OL}${d.key}`,
    read: isPublic ? 'text' : iaId ? 'embed' : 'none',
    embedUrl: iaId ? `https://archive.org/embed/${iaId}` : undefined,
    downloadUrl: isPublic && iaId ? `https://archive.org/download/${iaId}` : undefined,
    rating: d.ratings_average,
    score: (d.cover_i ? 1 : 0) + (isPublic ? 2 : 0) + Math.min(d.edition_count ?? 0, 12) / 12,
  };
}

export async function searchOL(q: string, lang?: string, page = 1): Promise<Book[]> {
  const p = new URLSearchParams({ q, limit: '24', page: String(page), fields: OL_FIELDS });
  if (lang) p.set('language', lang);
  const data = await jget<{ docs?: OLDoc[] }>(`${OL}/search.json?${p.toString()}`);
  return (data?.docs ?? []).filter((d) => d?.title && d?.key).map(olBook);
}

export async function olList(params: Record<string, string>, limit = 18): Promise<Book[]> {
  const p = new URLSearchParams({ ...params, limit: String(limit), fields: OL_FIELDS });
  const data = await jget<{ docs?: OLDoc[] }>(`${OL}/search.json?${p.toString()}`);
  return (data?.docs ?? []).filter((d) => d?.title && d?.key).map(olBook);
}

export async function olWork(olid: string) {
  return jget<any>(`${OL}/works/${olid}.json`);
}

export async function olEditions(olid: string): Promise<any[]> {
  const data = await jget<{ entries?: any[] }>(`${OL}/works/${olid}/editions.json?limit=60`);
  return data?.entries ?? [];
}

export async function olAuthor(akey: string) {
  const id = String(akey).replace('/authors/', '');
  return jget<any>(`${OL}/authors/${id}.json`);
}

/* -------------------------------- Google Books ------------------------------ */

type GBItem = {
  id: string;
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publishedDate?: string;
    description?: string;
    pageCount?: number;
    categories?: string[];
    averageRating?: number;
    language?: string;
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  };
  accessInfo?: {
    viewability?: string;
    publicDomain?: boolean;
    webReaderLink?: string;
    epub?: { isAvailable?: boolean; downloadLink?: string };
    pdf?: { isAvailable?: boolean; downloadLink?: string };
  };
};

export function gbBook(it: GBItem): Book | null {
  const v = it?.volumeInfo;
  if (!v?.title) return null;
  const thumb = (v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || '').replace('http://', 'https://');
  const a = it.accessInfo;
  const dl = a?.epub?.downloadLink || a?.pdf?.downloadLink;
  return {
    id: `gb:${it.id}`,
    source: 'gb',
    title: v.title,
    subtitle: v.subtitle,
    authors: v.authors ?? [],
    year: year(v.publishedDate),
    cover: thumb ? thumb.replace('&edge=curl', '') : undefined,
    languages: v.language ? [v.language] : undefined,
    subjects: v.categories?.slice(0, 8),
    description: v.description,
    sourceUrl: `https://books.google.com/books?id=${it.id}`,
    read: a?.publicDomain && dl ? 'text' : 'embed',
    embedUrl: a?.publicDomain && dl ? undefined : `https://books.google.com/books?id=${it.id}&output=embed`,
    downloadUrl: a?.publicDomain && dl ? dl : undefined,
    pages: v.pageCount,
    rating: v.averageRating,
    score: (thumb ? 1 : 0) + (a?.publicDomain ? 1.5 : 0) + (v.description ? 0.5 : 0),
  };
}

export async function searchGB(q: string, lang?: string, page = 1, key?: string): Promise<Book[]> {
  const p = new URLSearchParams({
    q,
    maxResults: '20',
    startIndex: String((page - 1) * 20),
    printType: 'books',
    country: 'EG',
  });
  if (lang) p.set('langRestrict', lang);
  if (key) p.set('key', key);
  const data = await jget<{ items?: GBItem[] }>(`${GB}?${p.toString()}`, 9000);
  return (data?.items ?? []).map(gbBook).filter(Boolean) as Book[];
}

export async function gbVolume(id: string): Promise<Book | null> {
  const data = await jget<GBItem>(`${GB}/${id}?country=EG`);
  return data ? gbBook(data) : null;
}

/* --------------------------------- Gutendex --------------------------------- */

export type PgBook = {
  id: number;
  title: string;
  authors: { name: string; birth_year?: number; death_year?: number }[];
  languages: string[];
  subjects: string[];
  download_count: number;
  formats: Record<string, string>;
};

export function pgBook(b: PgBook): Book {
  const f = b.formats || {};
  const textUrl = f['text/plain; charset=utf-8'] || f['text/plain'] || f['text/html; charset=utf-8'];
  const epub = f['application/epub+zip'];
  const html = f['text/html; charset=utf-8'];
  const cover = f['image/jpeg'];
  const formats: NonNullable<Book['formats']> = [];
  if (epub) formats.push({ label: 'EPUB', url: epub, kind: 'epub' });
  if (html) formats.push({ label: 'HTML', url: html, kind: 'html' });
  if (f['text/plain; charset=utf-8'] || f['text/plain'])
    formats.push({ label: 'TXT', url: f['text/plain; charset=utf-8'] || f['text/plain'], kind: 'text' });
  return {
    id: `pg:${b.id}`,
    source: 'pg',
    title: b.title,
    authors: (b.authors ?? []).map((a) => a.name).filter(Boolean),
    cover: cover || undefined,
    languages: b.languages,
    subjects: (b.subjects ?? []).slice(0, 8),
    sourceUrl: `https://www.gutenberg.org/ebooks/${b.id}`,
    read: textUrl ? 'text' : 'none',
    downloadUrl: epub || html || undefined,
    formats,
    score: 3 + Math.min(b.download_count ?? 0, 60000) / 60000,
  };
}

export async function searchPG(q: string, lang?: string, page = 1): Promise<Book[]> {
  const p = new URLSearchParams({ search: q, page: String(page) });
  if (lang) p.set('languages', lang);
  const opds = await searchPgOpds(q, page);
  if (opds.length) {
    if (!lang) return opds;
    const want = lang === 'ar' ? /^(ar|arabic)$/i : lang === 'en' ? /^(en|english)$/i : new RegExp(lang, 'i');
    const filtered = opds.filter((b) => (b.languages ?? []).some((l) => want.test(l)));
    return filtered.length ? filtered : opds;
  }
  const data = await jget<{ results?: PgBook[] }>(`${PG}/books?${p.toString()}`, 9000);
  return (data?.results ?? []).map(pgBook);
}

export async function pgDetail(id: string): Promise<PgBook | null> {
  return jget<PgBook>(`${PG}/books/${id}`, 15000);
}

/** Gutenberg's own OPDS records — used when Gutendex is slow or down. */
function decodeXml(t: string): string {
  return t
    .replace(/&#x([0-9a-f]+);/gi, (_m, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_m, d) => String.fromCodePoint(Number(d)))
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function parseOpds(xml: string): PgBook[] {
  const out: PgBook[] = [];
  for (const raw of xml.split('<entry>').slice(1)) {
    const block = raw.split('</entry>')[0];
    const idm = block.match(/ebooks\/(\d+)/);
    const tm = block.match(/<title>([\s\S]*?)<\/title>/);
    if (!idm || !tm) continue;
    const am =
      block.match(/<name>([\s\S]*?)<\/name>/) || block.match(/<content[^>]*type="text"[^>]*>([\s\S]*?)<\/content>/);
    const lm = block.match(/<dc:language>([^<]+)<\/dc:language>/);
    const formats: Record<string, string> = {};
    const re = /<link[^>]*href="([^"]+)"[^>]*type="([^"]+)"/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(block))) {
      const href = m[1];
      const type = m[2];
      if (href.startsWith('data:')) continue;
      if (type.includes('epub')) formats['application/epub+zip'] = href;
      else if (type.includes('text/plain')) formats['text/plain; charset=utf-8'] = href;
      else if (type.includes('text/html')) formats['text/html; charset=utf-8'] = href;
      else if (type === 'image/jpeg' || type === 'image/png') formats['image/jpeg'] = href;
    }
    if (!formats['text/plain; charset=utf-8'] && !formats['application/epub+zip']) {
      formats['text/plain; charset=utf-8'] = `https://www.gutenberg.org/cache/epub/${idm[1]}/pg${idm[1]}.txt`;
    }
    out.push({
      id: Number(idm[1]),
      title: decodeXml(tm[1]),
      authors: am ? [{ name: decodeXml(am[1]) }] : [],
      languages: lm ? [lm[1].trim()] : [],
      subjects: [],
      download_count: 0,
      formats,
    });
  }
  return out;
}

export async function pgOpds(id: string): Promise<PgBook | null> {
  const xml = await tget(`https://www.gutenberg.org/ebooks/${id}.opds`, 14000);
  if (!xml) return null;
  const entries = parseOpds(xml);
  if (entries.length) {
    const exact = entries.find((e) => e.id === Number(id)) ?? entries[0];
    return { ...exact, id: Number(id) };
  }
  const t = xml.match(/<title>([\s\S]*?)<\/title>/);
  if (!t) return null;
  const title = decodeXml(t[1]).replace(/\s+by\s+.+$/, '');
  const a = xml.match(/<name>([\s\S]*?)<\/name>/);
  return {
    id: Number(id),
    title,
    authors: a ? [{ name: decodeXml(a[1]) }] : [],
    languages: [],
    subjects: [],
    download_count: 0,
    formats: { 'text/plain; charset=utf-8': `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt` },
  };
}

export async function searchPgOpds(q: string, page = 1): Promise<Book[]> {
  const start = (page - 1) * 25 + 1;
  const xml = await tget(
    `https://www.gutenberg.org/ebooks/search.opds/?query=${encodeURIComponent(q)}&start_index=${start}`,
    15000
  );
  if (!xml) return [];
  return parseOpds(xml).map(pgBook);
}

/* ------------------------------ Internet Archive ---------------------------- */

type IADoc = {
  identifier: string;
  title?: string;
  creator?: string | string[];
  year?: string;
  language?: string | string[];
  downloads?: number;
};

export function iaBook(d: IADoc): Book {
  const lang = Array.isArray(d.language) ? d.language : d.language ? [d.language] : [];
  return {
    id: `ia:${d.identifier}`,
    source: 'ia',
    title: String(d.title || d.identifier),
    authors: Array.isArray(d.creator) ? d.creator : d.creator ? [d.creator] : [],
    year: year(d.year),
    cover: `${IA}/services/img/${d.identifier}`,
    languages: lang,
    sourceUrl: `${IA}/details/${d.identifier}`,
    read: 'embed',
    embedUrl: `${IA}/embed/${d.identifier}`,
    downloadUrl: `${IA}/download/${d.identifier}`,
    score: 1 + Math.min(d.downloads ?? 0, 40000) / 40000,
  };
}

export async function searchIA(q: string, lang?: string, page = 1): Promise<Book[]> {
  const p = new URLSearchParams({
    q: `(${q}) AND mediatype:texts`,
    rows: '16',
    page: String(page),
    output: 'json',
  });
  ['identifier', 'title', 'creator', 'year', 'language', 'downloads'].forEach((f) => p.append('fl[]', f));
  p.append('sort[]', 'downloads desc');
  const data = await jget<{ response?: { docs?: IADoc[] } }>(`${IA}/advancedsearch.php?${p.toString()}`);
  const docs = data?.response?.docs ?? [];
  const out = docs.filter((d) => d?.identifier).map(iaBook);
  if (!lang) return out;
  const want = lang === 'ar' ? /arab|^ar$/i : lang === 'en' ? /engl|^en$/i : new RegExp(lang, 'i');
  const filtered = out.filter((b) => (b.languages ?? []).some((l) => want.test(l)));
  return filtered.length ? filtered : out;
}

/* ---------------------------------- merging --------------------------------- */

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

export function mergeBooks(lists: Book[][], max = 40): Book[] {
  const seen = new Map<string, Book>();
  const order: string[] = [];
  for (const list of lists) {
    for (const b of list) {
      const key = `${norm(b.title).slice(0, 40)}|${norm(b.authors[0] ?? '').slice(0, 18)}`;
      const prev = seen.get(key);
      if (!prev) {
        seen.set(key, b);
        order.push(key);
      } else {
        // keep the richer record, but never lose a readable copy
        const better =
          (b.score ?? 0) > (prev.score ?? 0) || (!prev.cover && b.cover) || (prev.read === 'none' && b.read !== 'none');
        if (better) seen.set(key, { ...prev, ...b, id: prev.id, source: prev.source, sourceUrl: prev.sourceUrl, read: b.read !== 'none' ? b.read : prev.read, embedUrl: b.embedUrl ?? prev.embedUrl, downloadUrl: b.downloadUrl ?? prev.downloadUrl });
      }
    }
  }
  return order
    .map((k) => seen.get(k)!)
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    .slice(0, max);
}

export async function searchAll(q: string, lang?: string, page = 1, gbKey?: string) {
  const [ol, gb, pg, ia] = await Promise.allSettled([
    searchOL(q, lang, page),
    searchGB(q, lang, page, gbKey),
    searchPG(q, lang, page),
    page === 1 ? searchIA(q, lang, page) : Promise.resolve([]),
  ]);
  const grab = (r: PromiseSettledResult<Book[]>) => (r.status === 'fulfilled' ? r.value : []);
  const o = grab(ol), g = grab(gb), p = grab(pg), i = grab(ia);
  return {
    results: mergeBooks([p, o, g, i]),
    counts: { pg: p.length, ol: o.length, gb: g.length, ia: i.length },
  };
}

/* --------------------------------- detail ---------------------------------- */

async function olEnrich(title: string, author?: string) {
  const p = new URLSearchParams({ title, limit: '1', fields: 'key,title,cover_i,first_sentence,subtitle' });
  if (author) p.set('author', author);
  const d = await jget<{ docs?: any[] }>(`${OL}/search.json?${p.toString()}`, 8000);
  const doc = d?.docs?.[0];
  if (!doc) return null;
  const first = Array.isArray(doc.first_sentence) ? doc.first_sentence[0] : doc.first_sentence;
  return {
    cover: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : undefined,
    workKey: typeof doc.key === 'string' ? doc.key : undefined,
    first: typeof first === 'string' ? first : undefined,
  };
}

export async function getBook(id: string): Promise<BookDetail | null> {
  const [src, ...rest] = id.split(':');
  const key = rest.join(':');
  if (!key) return null;

  if (src === 'ol') {
    const [work, editions] = await Promise.all([olWork(key), olEditions(key)]);
    if (!work) return null;
    const coverId = work.covers?.find((c: number) => c > 0);
    const authors: any[] = [];
    for (const a of (work.authors ?? []).slice(0, 3)) {
      const k = a?.author?.key;
      if (k) {
        const au = await olAuthor(k);
        if (au) authors.push(au);
      }
    }
    const book: Book = {
      id,
      source: 'ol',
      title: work.title,
      subtitle: work.subtitle,
      authors: authors.map((a) => a.name).filter(Boolean),
      year: year(work.first_publish_date),
      cover: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : undefined,
      subjects: (work.subjects ?? []).slice(0, 18),
      sourceUrl: `${OL}/works/${key}`,
      read: 'none',
    };
    const eds: Edition[] = (editions ?? [])
      .filter((e) => e?.title)
      .map((e) => ({
        title: e.title,
        year: e.publish_date,
        publisher: (e.publishers ?? [])[0],
        languages: e.languages?.map((l: any) => l.key?.replace('/languages/', '')),
        cover: e.covers?.find((c: number) => c > 0)
          ? `https://covers.openlibrary.org/b/id/${e.covers.find((c: number) => c > 0)}-M.jpg`
          : undefined,
        url: `${OL}${e.key}`,
        archiveId: e.ocaid,
      }));
    const scan = eds.find((e) => e.archiveId);
    if (scan?.archiveId) {
      book.embedUrl = `https://archive.org/embed/${scan.archiveId}`;
      book.read = 'embed';
      book.downloadUrl = `https://archive.org/download/${scan.archiveId}`;
    }
    const desc =
      typeof work.description === 'string' ? work.description : work.description?.value || undefined;
    return {
      book,
      description: desc,
      authorBio: authors.slice(0, 2).map((a) => ({
        name: a.name,
        bio: typeof a.bio === 'string' ? a.bio : a.bio?.value || '',
        url: `${OL}/authors/${String(a.key).replace('/authors/', '')}`,
        birth: a.birth_date,
        death: a.death_date,
      })),
      editions: eds.slice(0, 24),
      translations: eds.filter((e) => e.languages?.length).slice(0, 24),
      related: [],
    };
  }

  if (src === 'gb') {
    const book = await gbVolume(key);
    if (!book) return null;
    return { book, description: book.description };
  }

  if (src === 'pg') {
    const b = (await pgOpds(key)) ?? (await pgDetail(key));
    if (!b) return null;
    const book = pgBook(b);
    const extra = await jget<{ summaries?: string[] }>(`${PG}/books/${key}`, 6000);
    let description = extra?.summaries?.[0];
    const enrich = await olEnrich(book.title, book.authors[0]);
    if (enrich?.cover) book.cover = enrich.cover;
    if (!description && enrich?.workKey) {
      const work = await olWork(String(enrich.workKey).replace('/works/', ''));
      const d = typeof work?.description === 'string' ? work.description : work?.description?.value;
      if (d) description = d;
    }
    if (!description && enrich?.first) description = enrich.first;
    return { book, description };
  }

  if (src === 'ia') {
    const meta = await jget<any>(`${IA}/metadata/${key}`);
    const m = meta?.metadata;
    if (!m) return null;
    const book: Book = {
      id,
      source: 'ia',
      title: String(m.title || key),
      authors: Array.isArray(m.creator) ? m.creator : m.creator ? [m.creator] : [],
      year: year(m.date || m.year || m.publicdate),
      cover: `${IA}/services/img/${key}`,
      languages: Array.isArray(m.language) ? m.language : m.language ? [m.language] : [],
      subjects: Array.isArray(m.subject) ? m.subject.slice(0, 12) : m.subject ? [m.subject] : [],
      sourceUrl: `${IA}/details/${key}`,
      read: 'embed',
      embedUrl: `${IA}/embed/${key}`,
      downloadUrl: `${IA}/download/${key}`,
      pages: m.imagecount ? Number(m.imagecount) : undefined,
    };
    const desc = Array.isArray(m.description) ? m.description.join('\n') : m.description;
    return { book, description: typeof desc === 'string' ? desc.replace(/<[^>]+>/g, ' ').slice(0, 4000) : undefined };
  }

  return null;
}

/* ----------------------------------- home ---------------------------------- */

async function gutendexPopular(): Promise<PgBook[]> {
  for (const qs of ['sort=popular', 'sort=descending', '']) {
    const d = await jget<{ results?: PgBook[] }>(`${PG}/books${qs ? '?' + qs : ''}`, 14000);
    if (d?.results?.length) return d.results;
  }
  return [];
}

export async function getHome(): Promise<Home> {
  const [trend, fresh, arabic, free] = await Promise.allSettled([
    jget<{ works?: OLDoc[] }>(`${OL}/trending/daily.json?limit=18`),
    olList({ q: 'subject:fiction', sort: 'new' }, 18),
    olList({ q: 'subject:"arabic literature"', sort: 'new' }, 18),
    gutendexPopular(),
  ]);
  const t = trend.status === 'fulfilled' ? (trend.value?.works ?? []).map(olBook) : [];
  return {
    trending: t,
    fresh: fresh.status === 'fulfilled' ? fresh.value : [],
    arabic: arabic.status === 'fulfilled' ? arabic.value : [],
    free: free.status === 'fulfilled' ? (free.value ?? []).map(pgBook) : [],
    popular: [],
  };
}

/* ----------------------------------- text ---------------------------------- */

export async function getArchiveText(id: string) {
  const meta = await jget<any>(`${IA}/metadata/${id}`, 12000);
  const files: string[] = (meta?.files ?? []).map((f: any) => String(f?.name || ''));
  const candidate =
    files.find((f) => /_djvu\.txt$/i.test(f)) ||
    files.find((f) => /(^|\/)${id}\.txt$/i.test(f)) ||
    files.find((f) => /\.txt$/i.test(f));
  if (!candidate) return null;
  const raw = await tget(`${IA}/download/${id}/${encodeURIComponent(candidate)}`, 25000);
  if (!raw || raw.length < 400) return null;
  let body = raw.replace(/\r/g, '');
  const start = body.search(/\*\*\*\s*START OF (THE|THIS) PROJECT GUTENBERG/i);
  const end = body.search(/\*\*\*\s*END OF (THE|THIS) PROJECT GUTENBERG/i);
  if (start > -1) {
    body = body.slice(body.indexOf('\n', start) + 1, end > start ? end : undefined);
  } else if (/Project Gutenberg/i.test(body.slice(0, 2000))) {
    const t = body.search(/\n\s*Title:/i);
    if (t > -1) body = body.slice(t + 1);
  }
  const text = cleanGutenberg(body.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim());
  const m = meta?.metadata ?? {};
  return {
    id: `ia:${id}`,
    title: String(m.title || id),
    authors: Array.isArray(m.creator) ? m.creator : m.creator ? [m.creator] : [],
    text: text.length > 1_400_000 ? text.slice(0, 1_400_000) : text,
    truncated: text.length > 1_400_000,
  };
}


/** Strip Gutenberg's transcription markup and reflow hard-wrapped lines into paragraphs. */
function cleanGutenberg(raw: string): string {
  let t = raw;
  t = t.replace(/\[Illustration:[\s\S]{0,400}?\]/gi, ' ');
  t = t.replace(/\[Illustration\]/gi, ' ');
  t = t.replace(/\[_?\s*(Copyright|Transcriber|Produced by|E-?text|Note)[\s\S]{0,2000}?\]/gi, ' ');
  t = t.replace(/^[ \t]*(Produced by|E-?text prepared by|Transcriber'?s? note|HTML version|Updated editions)[^\n]*$/gim, '');
  t = t.replace(/^[ \t]*End of (the )?Project Gutenberg[\s\S]{0,300}$/gim, '');
  t = t.replace(/\[[_\s]*[^\]\n]{0,120}\]/g, (m) => (/_/.test(m) ? ' ' : m));
  t = t.replace(/\^\{([^}]{0,40})\}/g, '$1');
  t = t.replace(/_([^_\n]{1,120})_/g, '$1');
  t = t.replace(/_{2,}/g, '');
  t = t.replace(/^[ \t]*_[ \t]*/gm, '');
  const blocks = t.split(/\n[ \t]*\n/);
  const out: string[] = [];
  for (const rawBlock of blocks) {
    const lines = rawBlock.split('\n').map((l) => l.replace(/[ \t]+$/g, '')).filter((l) => l.trim().length);
    if (!lines.length) continue;
    if (lines.length === 1) {
      out.push(lines[0].trim());
      continue;
    }
    const verseLike =
      lines.filter((l) => l.trim().length < 45 && !/[.!?…:”"’']$/.test(l.trim())).length / lines.length;
    if (verseLike > 0.65) {
      out.push(lines.map((l) => l.trim()).join('\n'));
    } else {
      out.push(lines.map((l) => l.trim()).join(' ').replace(/\s{2,}/g, ' '));
    }
  }
  const boiler = /^(Note:|The Project Gutenberg eBook|This eBook is for the use|Title:|Author:|Release Date:|Language:|Credits:|Character set encoding:|Produced by|E-?text prepared|Transcriber|Updated editions|HTML version|Distributed Proofreading|Online Distributed|pgdp\.net|Text enclosed by|A carat character|Multiple superscripted|carat character is used)/i;
  let first = 0;
  while (first < Math.min(out.length, 12) && boiler.test(out[first].trim())) first++;
  return out.slice(first).join('\n\n');
}

export async function getGutenbergText(id: string) {
  const b = (await pgOpds(id)) ?? (await pgDetail(id));
  const f = b?.formats || {};
  const urls = [
    f['text/plain; charset=utf-8'],
    f['text/plain'],
    f['text/html; charset=utf-8'],
    `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`,
  ].filter(Boolean) as string[];
  for (const url of urls) {
    let raw = await tget(url, 20000);
    if (!raw) continue;
    if (url.includes('text/html')) {
      raw = raw
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<\/(p|div|h1|h2|h3|br|li)>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"');
    }
    const start = raw.search(/\*\*\*\s*START OF (THE|THIS) PROJECT GUTENBERG/i);
    const end = raw.search(/\*\*\*\s*END OF (THE|THIS) PROJECT GUTENBERG/i);
    if (start > -1 && end > start) raw = raw.slice(raw.indexOf('\n', start) + 1, end);
    const text = cleanGutenberg(
      raw
        .replace(/\r/g, '')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
    );
    if (text.length < 400) continue;
    const truncated = text.length > 1_400_000;
    return {
      id: `pg:${id}`,
      title: b?.title ?? `Gutenberg #${id}`,
      authors: (b?.authors ?? []).map((a) => a.name),
      text: truncated ? text.slice(0, 1_400_000) : text,
      truncated,
    };
  }
  return null;
}
