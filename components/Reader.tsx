'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { getProgress, readerPrefs, saveReaderPrefs, setProgress, type ReaderPrefs } from '@/lib/client';
import type { BookDetail } from '@/lib/types';

function paginate(text: string, size = 1900): string[] {
  const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const pages: string[] = [];
  let buf: string[] = [];
  let n = 0;
  for (const p of paras) {
    buf.push(p);
    n += p.length;
    if (n >= size) {
      pages.push(buf.join('\n\n'));
      buf = [];
      n = 0;
    }
  }
  if (buf.length) pages.push(buf.join('\n\n'));
  if (!pages.length) return [text];
  // Skip Gutenberg front matter (title page, publisher, contents) so reading starts in the book.
  const heading = /(^|\n)[ \t]{0,6}(CHAPTER|Chapter|BOOK|PART|الفصل|الباب)\s+([IVXLCDM]{1,7}|\d{1,3})\b/;
  for (let i = 0; i < Math.min(pages.length - 1, 24); i++) {
    if (/CONTENTS|Contents|ILLUSTRATIONS|Illustrations/.test(pages[i])) continue;
    if (heading.test(pages[i])) return pages.slice(i);
  }
  return pages;
}

export default function Reader({ id }: { id: string }) {
  const [detail, setDetail] = useState<BookDetail | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [pages, setPages] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [prefs, setPrefs] = useState<ReaderPrefs>({ size: 21, leading: 1.9, theme: 'paper', width: 34 });
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<'load' | 'ok' | 'none' | 'err'>('load');
  const bar = useRef<HTMLElement>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPrefs(readerPrefs());
    (async () => {
      try {
        const r = await fetch(`/api/book?id=${encodeURIComponent(id)}`);
        if (!r.ok) throw new Error('bad');
        const d = (await r.json()) as BookDetail;
        setDetail(d);
        const iaFromEmbed = d.book.embedUrl?.match(/archive\.org\/embed\/([^/?#]+)/)?.[1];
        const textId =
          d.book.id.startsWith('pg:') || d.book.id.startsWith('ia:')
            ? d.book.id
            : iaFromEmbed
              ? `ia:${iaFromEmbed}`
              : null;
        if (textId) {
          {
            const tr = await fetch(`/api/text?id=${encodeURIComponent(textId)}`);
            if (!tr.ok) { setState(d.book.embedUrl ? 'ok' : 'none'); return; }
            const tx = (await tr.json()) as { text: string };
            {
              const p = paginate(tx.text);
              setPages(p);
              const saved = getProgress(d.book.id);
              setPage(saved && saved.total === p.length ? Math.min(saved.page - 1, p.length - 1) : 0);
              setState('ok');
            }
          }
        } else if (d.book.embedUrl) {
          setState('ok');
        } else {
          setState('none');
        }
      } catch {
        setState('err');
      }
    })();
  }, [id]);

  const total = pages.length;
  const pct = total ? Math.round(((page + 1) / total) * 100) : 0;

  useEffect(() => {
    if (bar.current) bar.current.style.width = `${pct}%`;
  }, [pct]);

  useEffect(() => {
    if (state === 'ok' && detail && total > 0) {
      setProgress({
        id: detail.book.id,
        title: detail.book.title,
        authors: detail.book.authors ?? [],
        cover: detail.book.cover,
        page: page + 1,
        total,
      });
    }
  }, [page, total, state, detail]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') setPage((p) => Math.min(total - 1, p + 1));
      if (e.key === 'ArrowRight') setPage((p) => Math.max(0, p - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [total]);

  const go = (dir: number) => {
    setPage((p) => Math.max(0, Math.min(total - 1, p + dir)));
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const set = (patch: Partial<ReaderPrefs>) => {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    saveReaderPrefs(next);
  };

  const embed = detail?.book.embedUrl;
  const useEmbed = state === 'ok' && !total && embed;

  return (
    <div className="reader" data-theme={prefs.theme} style={{ '--r-size': `${prefs.size}px`, '--r-leading': String(prefs.leading), '--r-width': String(prefs.width) } as React.CSSProperties}>
      <div className="reader-bar" ref={top}>
        <Link href={detail ? `/book/${encodeURIComponent(detail.book.id)}` : '/'} className="icon-btn" aria-label="back">↩</Link>
        <div className="rt">{detail?.book.title ?? '…'}</div>
        {total > 0 && <div className="rp">{page + 1} / {total}</div>}
        <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-label="settings">Aa</button>
        {open && (
          <div className="settings-pop" onMouseLeave={() => setOpen(false)}>
            <div className="srow"><span>حجم الخط</span><input type="range" min={16} max={34} value={prefs.size} onChange={(e) => set({ size: Number(e.target.value) })} /></div>
            <div className="srow"><span>تباعد السطور</span><input type="range" min={1.5} max={2.6} step={0.1} value={prefs.leading} onChange={(e) => set({ leading: Number(e.target.value) })} /></div>
            <div className="srow"><span>عرض الصفحة</span><input type="range" min={26} max={46} value={prefs.width} onChange={(e) => set({ width: Number(e.target.value) })} /></div>
            <div className="srow">
              <span>الوضع</span>
              <div className="segs">
                {(['paper', 'sepia', 'night'] as const).map((th) => (
                  <button key={th} className={prefs.theme === th ? 'on' : ''} onClick={() => set({ theme: th })}>
                    {th === 'paper' ? 'ورق' : th === 'sepia' ? 'سيبيا' : 'ليلي'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="progress-line"><i ref={bar as any} /></div>

      {state === 'load' && <div className="reader-paper"><div className="loading-line"><span className="spinner" /> بنحمّل النص…</div></div>}

      {state === 'none' && (
        <div className="reader-paper">
          <p className="reader-text" style={{ fontSize: 18 }}>النص الكامل مش متاح هنا. تقدر تقرأه من المصدر.</p>
          {detail?.book.sourceUrl ? <a className="btn" href={detail.book.sourceUrl} target="_blank" rel="noopener">افتح عند المصدر ↗</a> : null}
        </div>
      )}

      {state === 'err' && <div className="reader-paper"><p className="reader-text">حصلت مشكلة. جرّب تحديث الصفحة.</p></div>}

      {useEmbed && (
        <iframe src={embed} style={{ width: '100%', height: 'calc(100vh - 70px)', border: 0 }} allowFullScreen title="reader" />
      )}

      {state === 'ok' && total > 0 && (
        <div className="reader-paper">
          <div className="reader-text">
            {pages[page].split(/\n{2,}/).map((p, i) => (
              <p key={i} dir="auto">{p}</p>
            ))}
          </div>
          <div className="reader-nav">
            <button className="btn" onClick={() => go(-1)} disabled={page === 0}>→ السابق</button>
            <span className="rp">{page + 1} / {total}</span>
            <button className="btn btn-primary" onClick={() => go(1)} disabled={page >= total - 1}>التالي ←</button>
          </div>
        </div>
      )}
    </div>
  );
}
