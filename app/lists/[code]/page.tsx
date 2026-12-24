import ListView from '@/components/ListView';

export const runtime = 'edge';

export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ListView code={code} />;
}
