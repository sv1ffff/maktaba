'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Cover, Shell, useLang } from './ui';
import type { Book } from '@/lib/types';

const SOURCE_LABEL: Record<string, string> = { ol: 'Open Library', gb: 'Google Books', pg: 'Gutenberg', ia: 'Archive' };

export default function SearchView({
  q,
  lang: qlang,
  type,
  heading,
  sub,
}: {
  q: string;
  lang?: string;
  type?: string;
  heading?: string;
  sub?: string;
}) {
  const { t, lang } = useLang();
  const [items, setItems] = useState<Book[] | null>(null);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    setItems(null);
    setPage(1);
  }, [q, qlang, type]);

  useEffect(() => {
    let alive = true;
    setMore(true);
    const l = type === 'ar' ? 'ar' : type === 'en' ? 'en' : qlang || '';
    (async () => {
      try {
        const r = await fetch(`/api/search?q=${encodeURIComponent(q)}&lang=${l}&page=${page}`);
        const d = (await r.json()) as { results?: Book[]; counts?: Record<string, number> };
        if (!alive) return;
        const list: Book[] = d.results ?? [];
        setCounts(d.counts ?? {});
        setItems((prev) => (page === 1 || !prev ? list : [...prev, ...list.filter((b) => !prev.some((x) => x.id === b.id))]));
      } catch {
        if (alive) setItems((prev) => prev ?? []);
      } finally {
        if (alive) setMore(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [q, qlang, type, page]);

  const shown = (items ?? []).filter((b) => (type === 'full' ? b.read !== 'none' : true));
  const tabs = [
    { k: 'all', label: t('filter_all') },
    { k: 'ar', label: t('filter_ar') },
    { k: 'en', label: t('filter_en') },
    { k: 'full', label: t('filter_full') },
  ];
  const base = `/search?q=${encodeURIComponent(q)}`;

  return (
    <Shell>
      <div className="wrap">
        <div className="page-head">
          <h1 className="serif">{heading ?? (q ? `«${q}»` : t('search_btn'))}</h1>
          <p>{sub ?? (items ? `${shown.length} ${t('results')}` : t('searching'))}</p>
        </div>
        <div className="chips" style={{ marginBottom: 8 }}>
          {tabs.map((tb) => (
            <Link key={tb.k} href={tb.k === 'all' ? base : `${base}&type=${tb.k}`} className={`chip ${(type ?? 'all') === tb.k ? 'on' : ''}`}>
              {tb.label}
            </Link>
          ))}
          {counts.ol ? <span className="badge">OL {counts.ol}</span> : null}
          {counts.gb ? <span className="badge">GB {counts.gb}</span> : null}
          {counts.pg ? <span className="badge">PG {counts.pg}</span> : null}
          {counts.ia ? <span className="badge">IA {counts.ia}</span> : null}
        </div>

        {!items && (
          <div className="rows">
            {Array.from({ length: 6 }).map((_, i) => (
              <div className="row" key={i}>
                <div className="cover skel" style={{ width: 62 }} />
                <div>
                  <div className="skel" style={{ height: 16, width: '45%' }} />
                  <div className="skel" style={{ height: 11, width: '28%', marginTop: 8 }} />
                </div>
                <div />
              </div>
            ))}
          </div>
        )}

        {items && shown.length === 0 && <div className="empty">{t('no_results')}</div>}

        {shown.length > 0 && (
          <div className="rows">
            {shown.map((b) => (
              <div className="row" key={b.id}>
                <Link href={`/book/${encodeURIComponent(b.id)}`}>
                  <Cover book={b} />
                </Link>
                <div>
                  <Link href={`/book/${encodeURIComponent(b.id)}`}>
                    <h3 className="row-title">{b.title}</h3>
                  </Link>
                  <div className="row-meta">
                    <span>{b.authors?.join('، ') || '—'}</span>
                    {b.year ? <span>· {b.year}</span> : null}
                    {b.languages?.length ? <span>· {b.languages.slice(0, 2).join(' / ')}</span> : null}
                    <span className={`badge ${b.read !== 'none' ? 'green' : ''}`}>{SOURCE_LABEL[b.source] ?? b.source}</span>
                    {b.read === 'text' ? <span className="badge green">{t('read')}</span> : null}
                  </div>
                </div>
                <div className="row-actions">
                  {b.read === 'text' ? (
                    <Link className="btn btn-primary" href={`/read/${encodeURIComponent(b.id)}`}>{t('read')}</Link>
                  ) : b.embedUrl ? (
                    <Link className="btn" href={`/read/${encodeURIComponent(b.id)}`}>{t('preview')}</Link>
                  ) : (
                    <a className="btn" href={b.sourceUrl} target="_blank" rel="noopener">{t('source')}</a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {items && shown.length >= 20 && (
          <div style={{ padding: '24px 0 10px', textAlign: 'center' }}>
            <button className="btn" disabled={more} onClick={() => setPage((p) => p + 1)}>
              {more ? t('searching') : t('more')}
            </button>
          </div>
        )}
        <div className="stack-40" />
      </div>
    </Shell>
  );
}
