import { getBook } from '@/lib/api';
import { cacheGet, cachePut, viewBump } from '@/lib/db';

export const runtime = 'edge';

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!id || !/^(ol|gb|pg|ia):/.test(id)) return Response.json({ error: 'bad id' }, { status: 400 });

  const key = `b:v3:${id}`;
  const hit = await cacheGet<any>(key);
  if (hit) {
    viewBump({ id, title: hit.book?.title ?? '', author: hit.book?.authors?.[0], cover: hit.book?.cover }).catch(() => {});
    return Response.json(hit, { headers: { 'cache-control': 'public, max-age=3600' } });
  }
  const data = await getBook(id);
  if (!data) return Response.json({ error: 'not found' }, { status: 404 });
  await cachePut(key, data, 604800);
  viewBump({ id, title: data.book.title, author: data.book.authors?.[0], cover: data.book.cover }).catch(() => {});
  return Response.json(data, { headers: { 'cache-control': 'public, max-age=3600' } });
}
