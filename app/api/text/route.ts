import { getGutenbergText } from '@/lib/api';

export const runtime = 'edge';

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('id') || '';
  const m = id.match(/^pg:(\d+)$/);
  if (!m) return Response.json({ error: 'bad id' }, { status: 400 });

  const cache = (globalThis as any).caches?.default;
  const cacheKey = new Request(`https://maktaba.saiff.cyou/api/text?id=pg:${m[1]}&v=2`);
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }
  const data = await getGutenbergText(m[1]);
  if (!data) return Response.json({ error: 'no text' }, { status: 404 });
  const res = Response.json(data, { headers: { 'cache-control': 'public, max-age=604800' } });
  if (cache) await cache.put(cacheKey, res.clone());
  return res;
}
