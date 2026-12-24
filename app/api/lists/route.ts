import { listCreate, listGet } from '@/lib/db';

export const runtime = 'edge';

export async function GET(req: Request) {
  const code = (new URL(req.url).searchParams.get('code') || '').replace(/[^a-z0-9]/gi, '').slice(0, 12);
  if (!code) return Response.json({ error: 'bad code' }, { status: 400 });
  const data = await listGet(code);
  if (!data) return Response.json({ error: 'not found' }, { status: 404 });
  return Response.json(data);
}

export async function POST(req: Request) {
  let body: any = null;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'bad json' }, { status: 400 });
  }
  const items = Array.isArray(body?.items) ? body.items.slice(0, 200) : [];
  if (!items.length) return Response.json({ error: 'empty' }, { status: 400 });
  const code = await listCreate(String(body?.title || 'قايمة قراءة'), items);
  if (!code) return Response.json({ error: 'storage unavailable' }, { status: 503 });
  return Response.json({ code, url: `https://maktaba.saiff.cyou/lists/${code}` });
}
