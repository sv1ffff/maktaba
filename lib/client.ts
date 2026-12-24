import type { Book } from './types';

const K = {
  progress: 'maktaba:progress',
  saved: 'maktaba:saved',
  lang: 'maktaba:lang',
  theme: 'maktaba:reader-theme',
  prefs: 'maktaba:reader-prefs',
};

export type ProgressItem = {
  id: string;
  title: string;
  authors: string[];
  cover?: string;
  page: number;
  total: number;
  ts: number;
};

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked */
  }
}

export function allProgress(): ProgressItem[] {
  const p = read<Record<string, ProgressItem>>(K.progress, {});
  return Object.values(p).sort((a, b) => b.ts - a.ts);
}

export function getProgress(id: string): ProgressItem | undefined {
  return read<Record<string, ProgressItem>>(K.progress, {})[id];
}

export function setProgress(item: Omit<ProgressItem, 'ts'>) {
  const p = read<Record<string, ProgressItem>>(K.progress, {});
  p[item.id] = { ...item, ts: Date.now() };
  write(K.progress, p);
}

export function clearProgress(id: string) {
  const p = read<Record<string, ProgressItem>>(K.progress, {});
  delete p[id];
  write(K.progress, p);
}

export function savedBooks(): Book[] {
  return read<Book[]>(K.saved, []);
}

export function isSaved(id: string): boolean {
  return savedBooks().some((b) => b.id === id);
}

export function toggleSaved(book: Book): boolean {
  const list = savedBooks();
  const i = list.findIndex((b) => b.id === book.id);
  if (i >= 0) {
    list.splice(i, 1);
    write(K.saved, list);
    return false;
  }
  list.unshift(book);
  write(K.saved, list.slice(0, 400));
  return true;
}

export function addManySaved(books: Book[]) {
  const list = savedBooks();
  for (const b of books) if (!list.some((x) => x.id === b.id)) list.push(b);
  write(K.saved, list.slice(0, 400));
}

export function getLang(): 'ar' | 'en' {
  return read<'ar' | 'en'>(K.lang, 'ar');
}

export function setLang(l: 'ar' | 'en') {
  write(K.lang, l);
  document.documentElement.lang = l;
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
}

export type ReaderPrefs = { size: number; leading: number; theme: 'paper' | 'sepia' | 'night'; width: number };

export function readerPrefs(): ReaderPrefs {
  return read<ReaderPrefs>(K.prefs, { size: 21, leading: 1.9, theme: 'paper', width: 34 });
}

export function saveReaderPrefs(p: ReaderPrefs) {
  write(K.prefs, p);
}
