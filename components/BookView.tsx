'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Cover, Shell, useLang } from './ui';
import { isSaved, toggleSaved } from '@/lib/client';
import type { BookDetail } from '@/lib/types';

const SOURCE_LABEL: Record<string, string> = { ol: 'Open Library', gb: 'Google Books', pg: 'Project Gutenberg', ia: 'Internet Archive' };

export default function BookView({ id }: { id: string }) {
  const { t, lang } = useLang();
  const [data, setData] = useState<BookDetail | null>(null);
  const [err, setErr] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`/api/book?id=${encodeURIComponent(id)}`);
        if (!r.ok) throw new Error('bad');
        setData((await r.json()) as BookDetail);
      } catch {
        setErr(true);
      }
    })();
  }, [id]);

  useEffect(() => {
    if (data) setSaved(isSaved(data.book.id));
  }, [data]);

  if (err)
    return (
      <Shell>
        <div className="wrap"><div className="empty">{t('error')}</div></div>
      </Shell>
    );

  if (!data)
    return (
      <Shell>
        <div className="wrap book-page">
          <div className="book-hero">
            <div className="cover skel" style={{ width: 232, height: 348 }} />
            <div>
              <div className="skel" style={{ height: 34, width: '70%' }} />
              <div className="skel" style={{ height: 14, width: '40%', marginTop: 14 }} />
              <div className="skel" style={{ height: 90, width: '100%', marginTop: 26 }} />
            </div>
          </div>
        </div>
      </Shell>
    );

  const b = data.book;
  const readHref = b.read === 'text' || b.embedUrl ? `/read/${encodeURIComponent(b.id)}` : null;

  return (
    <Shell>
      <div className="wrap book-page">
        <div className="crumbs">
          <Link href="/">{lang === 'ar' ? 'مكتبة' : 'Maktaba'}</Link>
          <span>/</span>
          <span>{SOURCE_LABEL[b.source] ?? b.source}</span>
        </div>

        <div className="book-hero">
          <div>
            <Cover book={b} />
          </div>
          <div>
            <h1 className="book-title">{b.title}</h1>
            {b.subtitle ? <p className="book-sub">{b.subtitle}</p> : null}
            <p className="book-byline">
              {t('from')} {b.authors?.length ? b.authors.join('، ') : '—'}
            </p>

            <div className="actions">
              {b.read === 'text' && readHref ? (
                <Link className="btn btn-primary" href={readHref}>{t('read_now')}</Link>
              ) : b.embedUrl && readHref ? (
                <Link className="btn btn-primary" href={readHref}>{t('preview')}</Link>
              ) : null}
              {b.downloadUrl ? (
                <a className="btn" href={b.downloadUrl} target="_blank" rel="noopener">{t('download')}</a>
              ) : null}
              <a className="btn btn-ghost" href={b.sourceUrl} target="_blank" rel="noopener">{t('open_source')} ↗</a>
              <button
                className="btn"
                onClick={() => setSaved(toggleSaved(b))}
              >
                {saved ? `★ ${t('saved')}` : `☆ ${t('save')}`}
              </button>
            </div>

            <div className="meta-grid">
              {b.year ? (
                <div><div className="meta-k">{t('year')}</div><div className="meta-v">{b.year}</div></div>
              ) : null}
              {b.languages?.length ? (
                <div><div className="meta-k">{t('language')}</div><div className="meta-v">{b.languages.slice(0, 3).join(' · ')}</div></div>
              ) : null}
              {b.pages ? (
                <div><div className="meta-k">{t('pages')}</div><div className="meta-v">{b.pages}</div></div>
              ) : null}
              <div><div className="meta-k">{t('source')}</div><div className="meta-v">{SOURCE_LABEL[b.source] ?? b.source}</div></div>
              {b.formats?.length ? (
                <div>
                  <div className="meta-k">PDF / EPUB</div>
                  <div className="meta-v">
                    {b.formats.slice(0, 3).map((f) => (
                      <a key={f.url} href={f.url} target="_blank" rel="noopener" style={{ marginInlineEnd: 8, borderBottom: '1px solid var(--line-2)' }}>{f.label}</a>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            {data.description ? (
              <>
                <h2 className="h3">{t('description')}</h2>
                <div className="prose">
                  {data.description.split(/\n{2,}/).slice(0, 8).map((p, i) => (
                    <p key={i} dir="auto">{p.replace(/<[^>]+>/g, ' ').replace(/\(This is an automatically generated summary\.\)/g, '').slice(0, 1200)}</p>
                  ))}
                </div>
              </>
            ) : null}

            {b.subjects?.length ? (
              <>
                <h2 className="h3">{t('subjects')}</h2>
                <div className="chip-list">
                  {b.subjects.slice(0, 14).map((s) => (
                    <Link key={s} href={`/search?q=${encodeURIComponent(s)}`}>{s}</Link>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </div>

        {data.authorBio?.length ? (
          <>
            <h2 className="h3">{t('author')}</h2>
            {data.authorBio.map((a) => (
              <div className="author-bio" key={a.name}>
                <div className="n">{a.name}</div>
                {(a.birth || a.death) && <div className="m" style={{ fontSize: 12, color: 'var(--ink-3)' }}>{a.birth} — {a.death}</div>}
                {a.bio ? <div className="b">{a.bio.replace(/<[^>]+>/g, ' ').slice(0, 900)}</div> : null}
                {a.url ? <a href={a.url} target="_blank" rel="noopener" className="section-link">{SOURCE_LABEL.ol} ↗</a> : null}
              </div>
            ))}
          </>
        ) : null}

        {data.editions && data.editions.length > 1 ? (
          <>
            <h2 className="h3">{t('editions')} <span className="muted" style={{ fontSize: 13 }}>({data.editions.length})</span></h2>
            <div className="editions">
              {data.editions.slice(0, 18).map((e, i) => (
                <div className="edition" key={`${e.url}-${i}`}>
                  <div>
                    <div className="t">{e.title}</div>
                    <div className="m">{[e.publisher, e.year].filter(Boolean).join(' · ') || '—'}</div>
                  </div>
                  <div className="m">{e.languages?.join(', ') || ''}</div>
                  <a href={e.archiveId ? `https://archive.org/details/${e.archiveId}` : e.url} target="_blank" rel="noopener" className="section-link">
                    {e.archiveId ? t('read') : t('source')} ↗
                  </a>
                </div>
              ))}
            </div>
          </>
        ) : null}
        <div className="stack-40" />
      </div>
    </Shell>
  );
}
