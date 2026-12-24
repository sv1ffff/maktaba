import { getRequestContext } from '@cloudflare/next-on-pages';

export function db(): any | null {
  try {
    const ctx: any = getRequestContext();
    return ctx?.env?.DB ?? null;
  } catch {
    return null;
  }
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const d = db();
  if (!d) return null;
  try {
    const row = await d.prepare('SELECT v FROM cache WHERE k = ? AND exp > ?').bind(key, Date.now()).first();
    return row?.v ? (JSON.parse(row.v) as T) : null;
  } catch {
    return null;
  }
}

export async function cachePut(key: string, value: unknown, ttlSeconds: number): Promise<void> {
  const d = db();
  if (!d) return;
  try {
    await d
      .prepare('INSERT OR REPLACE INTO cache (k, v, exp) VALUES (?, ?, ?)')
      .bind(key, JSON.stringify(value), Date.now() + ttlSeconds * 1000)
      .run();
  } catch {
    /* cache is best effort */
  }
}

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

export function newCode(len = 8): string {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < len; i++) out += ALPHABET[bytes[i] % ALPHABET.length];
  return out;
}

export async function listCreate(title: string, payload: unknown): Promise<string | null> {
  const d = db();
  if (!d) return null;
  const code = newCode(8);
  const now = Date.now();
  try {
    await d
      .prepare('INSERT INTO lists (code, title, payload, created_at, updated_at) VALUES (?, ?, ?, ?, ?)')
      .bind(code, title.slice(0, 120), JSON.stringify(payload).slice(0, 60000), now, now)
      .run();
    return code;
  } catch {
    return null;
  }
}

export async function listGet(code: string) {
  const d = db();
  if (!d) return null;
  try {
    const row = await d.prepare('SELECT code, title, payload, created_at FROM lists WHERE code = ?').bind(code).first();
    if (!row) return null;
    d.prepare('UPDATE lists SET views = views + 1 WHERE code = ?').bind(code).run().catch(() => {});
    return { code: row.code, title: row.title, createdAt: row.created_at, items: JSON.parse(row.payload) };
  } catch {
    return null;
  }
}

export async function viewBump(b: { id: string; title: string; author?: string; cover?: string }) {
  const d = db();
  if (!d) return;
  try {
    await d
      .prepare(
        'INSERT INTO book_views (book_id, title, author, cover, views, updated_at) VALUES (?, ?, ?, ?, 1, ?) ON CONFLICT(book_id) DO UPDATE SET views = views + 1, updated_at = excluded.updated_at'
      )
      .bind(b.id, b.title, b.author ?? '', b.cover ?? '', Date.now())
      .run();
  } catch {
    /* ignore */
  }
}

export async function viewsTop(limit = 10) {
  const d = db();
  if (!d) return [];
  try {
    const res = await d
      .prepare('SELECT book_id, title, author, cover, views FROM book_views ORDER BY views DESC LIMIT ?')
      .bind(limit)
      .all();
    return (res?.results ?? []).map((r: any) => ({
      id: r.book_id,
      title: r.title,
      author: r.author,
      cover: r.cover,
      views: r.views,
    }));
  } catch {
    return [];
  }
}
