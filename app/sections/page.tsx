import Link from 'next/link';
import { Shell } from '@/components/ui';
import { GENRES } from '@/lib/genres';

export const metadata = { title: 'الأقسام' };

export default function Page() {
  return (
    <Shell>
      <div className="wrap">
        <div className="page-head">
          <h1>الأقسام</h1>
          <p>اختار نوع، وهنجيب لك كتب عربية وإنجليزية فيه.</p>
        </div>
        <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))' }}>
          {GENRES.map((g) => (
            <Link key={g.slug} href={`/section/${g.slug}`} className="notice" style={{ display: 'block' }}>
              <div className="serif" style={{ fontSize: 20 }}>{g.ar}</div>
              <div className="muted" style={{ fontSize: 12 }}>{g.en}</div>
            </Link>
          ))}
        </div>
        <div className="stack-40" />
      </div>
    </Shell>
  );
}
