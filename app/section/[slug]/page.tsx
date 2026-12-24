import { notFound } from 'next/navigation';
import SearchView from '@/components/SearchView';
import { genreBySlug } from '@/lib/genres';

export const runtime = 'edge';

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = genreBySlug(slug);
  if (!g) {
    notFound();
    throw new Error('unknown section');
  }
  return <SearchView q={g.q} heading={g.ar} sub={g.en} />;
}
