import { getHome } from '@/lib/api';
import { cacheGet, cachePut, viewsTop } from '@/lib/db';

export const runtime = 'edge';

export async function GET() {
  const hit = await cacheGet<any>('home:v4');
  if (hit) return Response.json(hit, { headers: { 'cache-control': 'public, max-age=900' } });
  const data = await getHome();
  data.popular = await viewsTop(10);
  await cachePut('home:v4', data, 3600);
  return Response.json(data, { headers: { 'cache-control': 'public, max-age=900' } });
}
