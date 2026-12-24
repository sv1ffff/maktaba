import { getArchiveText, getGutenbergText } from '@/lib/api';

export const runtime = 'edge';

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('id') || '';
  const pg = id.match(/^pg:(\d+)$/);
  const ia = id.match(/^ia:([A-Za-z0-9._-]+)$/);
  if (!pg && !ia) return Response.json({ error: 'bad id' }, { status: 400 });

  const cache = (globalThis as any).caches?.default;
  const cacheKey = new Request(`https://maktaba.saiff.cyou/api/text?id=${id}&v=8`);
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) return hit;
  }
  const data = pg ? await getGutenbergText(pg[1]) : await getArchiveText(ia![1]);
  if (!data) return Response.json({ error: 'no text' }, { status: 404 });
  const res = Response.json(data, { headers: { 'cache-control': 'public, max-age=604800' } });
  if (cache) await cache.put(cacheKey, res.clone());
  return res;
}
