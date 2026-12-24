'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Cover, Shell, Toast, useLang } from './ui';
import { addManySaved } from '@/lib/client';
import type { Book } from '@/lib/types';

export default function ListView({ code }: { code: string }) {
  const { t } = useLang();
  const [data, setData] = useState<{ title?: string; items: Book[] } | null>(null);
  const [missing, setMissing] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(`/api/lists?code=${encodeURIComponent(code)}`);
        if (!r.ok) throw new Error('bad');
        setData((await r.json()) as { title?: string; items: Book[] });
      } catch {
        setMissing(true);
      }
    })();
  }, [code]);

  return (
    <Shell>
      <div className="wrap">
        <div className="page-head">
          <h1>{data?.title || t('list_title')}</h1>
          <p>{t('list_from')} · {data?.items?.length ?? 0} {t('results')}</p>
        </div>
        {missing && <div className="empty">{t('list_missing')}</div>}
        {data && (data.items?.length ?? 0) > 0 && (
          <div className="actions">
            <button
              className="btn btn-primary"
              onClick={() => {
                addManySaved(data.items);
                setToast(t('saved'));
                setTimeout(() => setToast(''), 2000);
              }}
            >
              {t('add_all')}
            </button>
          </div>
        )}
        <div className="grid-cards">
          {(data?.items ?? []).map((b) => (
            <div className="card" key={b.id}>
              <Link href={`/book/${encodeURIComponent(b.id)}`}><Cover book={b} /></Link>
              <div className="card-title">{b.title}</div>
              <div className="card-author">{b.authors?.[0]}</div>
            </div>
          ))}
        </div>
        <div className="stack-40" />
      </div>
      {toast ? <Toast msg={toast} /> : null}
    </Shell>
  );
}
