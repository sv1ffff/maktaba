'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { t as tr, type Lang } from '@/lib/i18n';
import { getLang, setLang } from '@/lib/client';
import type { Book } from '@/lib/types';

type LangCtx = { lang: Lang; setL: (l: Lang) => void; t: (k: string) => string };
const Ctx = createContext<LangCtx>({ lang: 'ar', setL: () => {}, t: (k) => k });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('ar');
  useEffect(() => {
    const l = getLang();
    setLangState(l);
    document.documentElement.lang = l;
    document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
  }, []);
  const setL = (l: Lang) => {
    setLangState(l);
    setLang(l);
  };
  return <Ctx.Provider value={{ lang, setL, t: (k: string) => tr(lang, k) }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

export function SearchIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="m16.5 16.5 4 4" />
    </svg>
  );
}

export function Header() {
  const { lang, setL, t } = useLang();
  const router = useRouter();
  const [q, setQ] = useState('');
  return (
    <header className="header">
      <div className="wrap header-in">
        <Link href="/" className="brand" aria-label="Maktaba">
          <span className="brand-ar">{lang === 'ar' ? 'مكتبة' : 'Maktaba'}</span>
          <span className="brand-en">{lang === 'ar' ? 'MAKTABA' : 'مكتبة'}</span>
        </Link>
        <form
          className="mini-search"
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
          }}
        >
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search_ph')} aria-label={t('search_ph')} />
        </form>
        <nav className="nav">
          <Link href="/sections" className="hide-sm">{t('nav_sections')}</Link>
          <Link href="/saved">{t('nav_saved')}</Link>
          <Link href="/about" className="hide-sm">{t('nav_about')}</Link>
          <button className="lang-btn" onClick={() => setL(lang === 'ar' ? 'en' : 'ar')}>
            {lang === 'ar' ? 'EN' : 'ع'}
          </button>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="footer">
      <div className="wrap footer-in">
        <div>
          <Link href="/" className="brand" style={{ marginBottom: 12 }}>
            <span className="brand-ar">مكتبة</span>
            <span className="brand-en">MAKTABA</span>
          </Link>
          <p className="note">{t('footer_note')}</p>
        </div>
        <div>
          <h4>{t('sources')}</h4>
          <a href="https://openlibrary.org" target="_blank" rel="noopener">Open Library</a>
          <a href="https://books.google.com" target="_blank" rel="noopener">Google Books</a>
          <a href="https://www.gutenberg.org" target="_blank" rel="noopener">Project Gutenberg</a>
          <a href="https://archive.org" target="_blank" rel="noopener">Internet Archive</a>
        </div>
        <div>
          <h4>{t('nav_about')}</h4>
          <Link href="/about">{t('about_title')}</Link>
          <Link href="/sections">{t('nav_sections')}</Link>
          <Link href="/saved">{t('nav_saved')}</Link>
          <a href="https://saiff.cyou" target="_blank" rel="noopener">Saif Fikry</a>
        </div>
      </div>
      <div className="wrap footer-bot">
        <span>© 2026 Maktaba · {t('footer_note')}</span>
        <span dir="ltr" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          Developed by <a href="https://saiff.cyou" target="_blank" rel="noopener noreferrer">Saif Fikry</a>
          <span aria-hidden>·</span>
          Powered by{' '}
          <a href="https://instagram.com/ostrevon" target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/ostrevon-wordmark-dark.svg" alt="Ostrevon" width="70" height="12" style={{ height: 12, width: 'auto', display: 'block', opacity: 0.75 }} loading="lazy" decoding="async" />
          </a>
        </span>
      </div>
    </footer>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  );
}

export function Cover({ book, className = '' }: { book: Book; className?: string }) {
  const [bad, setBad] = useState(false);
  return (
    <div className={`cover ${className}`}>
      {book.cover && !bad ? (
        <img src={book.cover} alt={book.title} loading="lazy" onError={() => setBad(true)} />
      ) : (
        <div className="cover-ph">
          <div className="cover-ph-rule" />
          <div className="cover-ph-title">{book.title}</div>
          <div className="cover-ph-author">{book.authors?.[0] ?? ''}</div>
          <div className="cover-ph-mark">MAKTABA</div>
        </div>
      )}
    </div>
  );
}

export function BookCard({ book }: { book: Book }) {
  return (
    <Link href={`/book/${encodeURIComponent(book.id)}`} className="card">
      <Cover book={book} />
      <div className="card-title">{book.title}</div>
      <div className="card-author">{book.authors?.join('، ') || '—'}</div>
    </Link>
  );
}

export function Shelf({
  title,
  num,
  books,
  href,
  linkLabel,
  loading,
}: {
  title: string;
  num: string;
  books: Book[];
  href?: string;
  linkLabel?: string;
  loading?: boolean;
}) {
  const { t } = useLang();
  return (
    <section className="section">
      <div className="section-head">
        <h2 className="section-title">
          <span className="num">{num}</span>
          <span className="serif" style={{ fontSize: 26, fontWeight: 700 }}>{title}</span>
        </h2>
        {href ? <Link href={href} className="section-link">{linkLabel ?? t('view_all')}</Link> : null}
      </div>
      <div className="track">
        {loading
          ? Array.from({ length: 7 }).map((_, i) => (
              <div className="card" key={i}>
                <div className="cover skel" />
                <div className="skel" style={{ height: 12, marginTop: 10, width: '85%' }} />
                <div className="skel" style={{ height: 10, marginTop: 6, width: '55%' }} />
              </div>
            ))
          : books.map((b) => <BookCard key={b.id} book={b} />)}
      </div>
    </section>
  );
}

export function Toast({ msg }: { msg: string }) {
  return <div className="toast">{msg}</div>;
}
