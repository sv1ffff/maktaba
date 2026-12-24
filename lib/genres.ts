export type Genre = { slug: string; ar: string; en: string; q: string; note?: string };

export const GENRES: Genre[] = [
  { slug: 'arabic-literature', ar: 'أدب عربي', en: 'Arabic literature', q: 'subject:"Arabic literature"' },
  { slug: 'fiction', ar: 'رواية', en: 'Fiction', q: 'subject:fiction' },
  { slug: 'poetry', ar: 'شعر', en: 'Poetry', q: 'subject:poetry' },
  { slug: 'history', ar: 'تاريخ', en: 'History', q: 'subject:history' },
  { slug: 'philosophy', ar: 'فلسفة', en: 'Philosophy', q: 'subject:philosophy' },
  { slug: 'science', ar: 'علوم', en: 'Science', q: 'subject:science' },
  { slug: 'self-help', ar: 'تنمية ذاتية', en: 'Self-help', q: 'subject:"self-help"' },
  { slug: 'children', ar: 'أطفال', en: 'Children', q: 'subject:"juvenile fiction"' },
  { slug: 'religion', ar: 'دين', en: 'Religion', q: 'subject:religion' },
  { slug: 'short-stories', ar: 'قصص قصيرة', en: 'Short stories', q: 'subject:"short stories"' },
  { slug: 'biography', ar: 'سير وتراجم', en: 'Biography', q: 'subject:biography' },
  { slug: 'art', ar: 'فن وتصميم', en: 'Art & design', q: 'subject:art' },
];

export function genreBySlug(slug: string): Genre | undefined {
  return GENRES.find((g) => g.slug === slug);
}
