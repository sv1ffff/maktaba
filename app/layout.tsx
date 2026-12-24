import type { Metadata, Viewport } from 'next';
import './fonts.css';
import './globals.css';
import { LangProvider } from '@/components/ui';

export const metadata: Metadata = {
  metadataBase: new URL('https://maktaba.saiff.cyou'),
  title: {
    default: 'مكتبة — مكتبة قراءة عربية وإنجليزية',
    template: '%s · مكتبة',
  },
  description:
    'بحث واحد في كتب عربية وإنجليزية، صفحة لكل كتاب، وقارئ جوه الموقع. ميتاداتا من Open Library وGoogle Books ونصوص كاملة من Project Gutenberg وأرشيف الإنترنت.',
  keywords: ['كتب', 'مكتبة', 'قراءة', 'كتب عربية', 'free books', 'Open Library', 'Gutenberg'],
  openGraph: {
    title: 'مكتبة — Maktaba',
    description: 'مكتبة قراءة عربية وإنجليزية: بحث واحد، صفحة كتاب، وقارئ جوه الموقع.',
    url: 'https://maktaba.saiff.cyou',
    siteName: 'Maktaba',
    locale: 'ar_EG',
    type: 'website',
  },
  twitter: { card: 'summary_large_image', title: 'مكتبة — Maktaba' },
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  themeColor: '#f6f0e4',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <LangProvider>{children}</LangProvider>
      </body>
    </html>
  );
}
