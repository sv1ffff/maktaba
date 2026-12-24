import { searchAll } from '@/lib/api';
import { cacheGet, cachePut } from '@/lib/db';

export const runtime = 'edge';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').trim().slice(0, 160);
  const lang = url.searchParams.get('lang') || '';
  const page = Math.max(1, Math.min(6, Number(url.searchParams.get('page') || '1')));
  if (!q) return Response.json({ results: [], counts: {}, q: '' });

  const key = `s:v2:${q.toLowerCase()}:${lang}:${page}`;
  const hit = await cacheGet<any>(key);
  if (hit) return Response.json(hit, { headers: { 'cache-control': 'public, max-age=300' } });

  const data = await searchAll(q, lang || undefined, page);
  const payload = { ...data, q, lang, page };
  await cachePut(key, payload, page === 1 ? 21600 : 86400);
  return Response.json(payload, { headers: { 'cache-control': 'public, max-age=300' } });
}
