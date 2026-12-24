'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Cover, SearchIcon, Shell, Shelf, useLang } from './ui';
import { allProgress, type ProgressItem } from '@/lib/client';
import { GENRES } from '@/lib/genres';
import type { Home } from '@/lib/types';

export default function HomeView() {
  const { t, lang } = useLang();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [home, setHome] = useState<Home | null>(null);
  const [cont, setCont] = useState<ProgressItem[]>([]);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCont(allProgress().slice(0, 8));
    (async () => {
      try {
        const r = await fetch('/api/home');
        if (!r.ok) throw new Error('bad');
        setHome((await r.json()) as Home);
      } catch {
        setHome({ trending: [], fresh: [], arabic: [], free: [], popular: [] });
      }
    })();
  }, []);

  useEffect(() => {
    let ctx: any;
    (async () => {
      const gsap = (await import('gsap')).default;
      const { ScrollTrigger } = await import('gsap/ScrollTrigger');
      gsap.registerPlugin(ScrollTrigger);
      ctx = gsap.context(() => {
        gsap.from('.hero-copy > *', { y: 16, opacity: 0, duration: 0.7, stagger: 0.07, ease: 'power3.out' });
        gsap.from('.fan-item', { y: 24, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', delay: 0.12 });
        gsap.utils.toArray('.section').forEach((s: any) => {
          gsap.from(s, { y: 20, opacity: 0, duration: 0.55, ease: 'power2.out', scrollTrigger: { trigger: s, start: 'top 94%' } });
        });
      }, root);
    })();
    return () => ctx?.revert();
  }, []);

  const fan = (home?.trending ?? []).filter((b) => b.cover).slice(0, 4);
  const quick = ['نجيب محفوظ', 'شعر عربي', 'فلسفة', 'تولستوي', 'self help'];

  return (
    <Shell>
      <div className="wrap" ref={root}>
        <section className="hero">
          <div className="hero-copy">
            <div className="kicker">{t('hero_kicker')}</div>
            <h1 className="h1">
              {lang === 'ar' ? (
                <>اقرأ اللي تحبه، من <em>أي مكتبة</em> في العالم.</>
              ) : (
                <>Read what you love, from <em>any library</em> in the world.</>
              )}
            </h1>
            <p className="lede">{t('hero_sub')}</p>
            <form
              className="searchbar"
              onSubmit={(e) => {
                e.preventDefault();
                if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
              }}
            >
              <SearchIcon size={20} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search_ph')} aria-label={t('search_ph')} autoComplete="off" />
              <button type="submit">{t('search_btn')}</button>
            </form>
            <div className="chips">
              <span className="lbl">{t('quick')}</span>
              {quick.map((k) => (
                <button key={k} className="chip" onClick={() => router.push(`/search?q=${encodeURIComponent(k)}`)}>
                  {k}
                </button>
              ))}
            </div>
          </div>
          <div className="hero-art">
            <div className="fan">
              {(fan.length ? fan : ([{ id: 'ph1', title: 'مكتبة', authors: [], source: 'ol', sourceUrl: '#' }, { id: 'ph2', title: 'Maktaba', authors: [], source: 'ol', sourceUrl: '#' }, { id: 'ph3', title: 'قراءة', authors: [], source: 'ol', sourceUrl: '#' }] as any)).map((b: any, i: number) => (
                <div className="fan-item" key={b.id}>
                  <Cover book={b} />
                </div>
              ))}
            </div>
          </div>
        </section>

        {cont.length > 0 && (
          <section className="section">
            <div className="section-head">
              <h2 className="section-title">
                <span className="num">٠٠</span>
                <span className="serif" style={{ fontSize: 26, fontWeight: 700 }}>{t('continue')}</span>
              </h2>
            </div>
            <div className="track">
              {cont.map((p) => (
                <Link key={p.id} href={`/read/${encodeURIComponent(p.id)}`} className="card" style={{ width: 200 }}>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <div style={{ width: 52, flex: '0 0 auto' }}>
                      <Cover book={{ id: p.id, title: p.title, authors: p.authors, cover: p.cover, source: 'ol', sourceUrl: '' }} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div className="card-title" style={{ margin: '0 0 4px', WebkitLineClamp: 2 }}>{p.title}</div>
                      <div className="card-author">{p.authors?.[0]}</div>
                    </div>
                  </div>
                  <div style={{ marginTop: 10, height: 3, background: 'var(--line)' }}>
                    <div style={{ height: '100%', width: `${Math.min(100, Math.round((p.page / Math.max(1, p.total)) * 100))}%`, background: 'var(--green)' }} />
                  </div>
                  <div className="card-author" style={{ marginTop: 5 }}>
                    {t('page')} {p.page} {t('of')} {p.total}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <Shelf num="٠١" title={t('trending')} books={home?.trending ?? []} loading={!home} href="/sections" linkLabel={t('view_all')} />
        <Shelf num="٠٢" title={t('fresh')} books={home?.fresh ?? []} loading={!home} href="/search?q=%2A&type=new" linkLabel={t('view_all')} />
        <Shelf num="٠٣" title={t('arabic_shelf')} books={home?.arabic ?? []} loading={!home} href="/section/arabic-literature" linkLabel={t('view_all')} />
        <Shelf num="٠٤" title={t('free_shelf')} books={home?.free ?? []} loading={!home} href="/search?q=*&type=full" linkLabel={t('view_all')} />
        {home?.popular && home.popular.length > 2 && (
          <Shelf
            num="٠٥"
            title={t('popular_shelf')}
            books={home.popular.map((p) => ({ id: p.id, title: p.title, authors: p.author ? [p.author] : [], cover: p.cover, source: 'ol', sourceUrl: '' })) as any}
          />
        )}

        <section className="section" style={{ paddingBottom: 30 }}>
          <div className="section-head">
            <h2 className="section-title">
              <span className="num">٠٦</span>
              <span className="serif" style={{ fontSize: 26, fontWeight: 700 }}>{t('nav_sections')}</span>
            </h2>
          </div>
          <div className="chips" style={{ marginTop: 4 }}>
            {GENRES.map((g) => (
              <Link key={g.slug} href={`/section/${g.slug}`} className="chip">
                {lang === 'ar' ? g.ar : g.en}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </Shell>
  );
}
