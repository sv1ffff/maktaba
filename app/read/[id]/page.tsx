import Reader from '@/components/Reader';

export const runtime = 'edge';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Reader id={decodeURIComponent(id)} />;
}
