'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Cover, Shell, Toast, useLang } from './ui';
import { savedBooks, toggleSaved } from '@/lib/client';
import type { Book } from '@/lib/types';

export default function SavedView() {
  const { t } = useLang();
  const [books, setBooks] = useState<Book[]>([]);
  const [toast, setToast] = useState('');
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => setBooks(savedBooks()), []);

  const share = async () => {
    setBusy(true);
    try {
      const r = await fetch('/api/lists', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title: 'قايمة قراءة', items: books.map((b) => ({ id: b.id, title: b.title, authors: b.authors, cover: b.cover, source: b.source })) }),
      });
      const d = (await r.json()) as { url?: string; code?: string };
      if (d.url) {
        setLink(d.url);
        try {
          await navigator.clipboard.writeText(d.url);
          setToast(t('copied'));
        } catch {}
      } else setToast('مش متاح دلوقتي');
    } catch {
      setToast(t('error'));
    } finally {
      setBusy(false);
      setTimeout(() => setToast(''), 2500);
    }
  };

  return (
    <Shell>
      <div className="wrap">
        <div className="page-head">
          <h1>{t('saved_title')}</h1>
          <p>{books.length} {t('results')}</p>
        </div>
        {books.length > 0 && (
          <div className="actions" style={{ marginTop: 10 }}>
            <button className="btn" onClick={share} disabled={busy}>{busy ? '…' : t('share_list')}</button>
            <span className="muted" style={{ fontSize: 12 }}>{t('share_hint')}</span>
          </div>
        )}
        {link ? <div className="notice" style={{ marginTop: 12 }} dir="ltr">{link}</div> : null}
        {books.length === 0 ? <div className="empty">{t('saved_empty')}</div> : null}
        <div className="grid-cards">
          {books.map((b) => (
            <div className="card" key={b.id}>
              <Link href={`/book/${encodeURIComponent(b.id)}`}><Cover book={b} /></Link>
              <div className="card-title">{b.title}</div>
              <div className="card-author">{b.authors?.[0]}</div>
              <button
                className="btn btn-ghost"
                style={{ padding: '2px 0', fontSize: 11 }}
                onClick={() => setBooks((list) => (toggleSaved(b), list.filter((x) => x.id !== b.id)))}
              >
                {t('unsave')}
              </button>
            </div>
          ))}
        </div>
        <div className="stack-40" />
      </div>
      {toast ? <Toast msg={toast} /> : null}
    </Shell>
  );
}
