import BookView from '@/components/BookView';

export const runtime = 'edge';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BookView id={decodeURIComponent(id)} />;
}
