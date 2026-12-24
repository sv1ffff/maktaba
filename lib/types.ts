export type Source = 'ol' | 'gb' | 'pg' | 'ia';

export type Book = {
  id: string;
  source: Source;
  title: string;
  subtitle?: string;
  authors: string[];
  year?: number;
  cover?: string;
  languages?: string[];
  subjects?: string[];
  description?: string;
  sourceUrl: string;
  read?: 'text' | 'embed' | 'none';
  embedUrl?: string;
  downloadUrl?: string;
  formats?: { label: string; url: string; kind: 'text' | 'epub' | 'pdf' | 'html' | 'other' }[];
  pages?: number;
  rating?: number;
  score?: number;
};

export type Edition = {
  title: string;
  year?: string;
  publisher?: string;
  languages?: string[];
  cover?: string;
  url: string;
  archiveId?: string;
};

export type BookDetail = {
  book: Book;
  description?: string;
  authorBio?: { name: string; bio: string; url?: string; birth?: string; death?: string }[];
  editions?: Edition[];
  translations?: Edition[];
  related?: Book[];
};

export type Home = {
  trending: Book[];
  fresh: Book[];
  arabic: Book[];
  free: Book[];
  popular: { id: string; title: string; author?: string; cover?: string; views: number }[];
};
