import SearchView from '@/components/SearchView';

export const runtime = 'edge';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; lang?: string; type?: string }>;
}) {
  const sp = await searchParams;
  return <SearchView q={(sp.q || '').trim()} lang={sp.lang} type={sp.type} />;
}
