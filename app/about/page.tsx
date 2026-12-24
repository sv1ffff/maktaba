import Link from 'next/link';
import { Shell } from '@/components/ui';

export const metadata = { title: 'عن المكتبة' };

export default function Page() {
  return (
    <Shell>
      <div className="wrap" style={{ maxWidth: 780 }}>
        <div className="page-head">
          <h1>عن المكتبة</h1>
        </div>
        <div className="prose">
          <p>
            مكتبة موقع قراءة عربي/إنجليزي. بحث واحد يلاقي كتب عربية وإنجليزية بالاسم أو المؤلف أو أي كلمة، صفحة لكل
            كتاب، وقارئ جوه الموقع بخط عربي كتابي.
          </p>
          <p>
            كل الميتاداتا والأغلفة من <a href="https://openlibrary.org" target="_blank" rel="noopener">Open Library</a> و
            <a href="https://books.google.com" target="_blank" rel="noopener"> Google Books</a>، والنصوص الكاملة من
            <a href="https://www.gutenberg.org" target="_blank" rel="noopener"> Project Gutenberg</a> و
            <a href="https://archive.org" target="_blank" rel="noopener"> أرشيف الإنترنت</a>.
          </p>
          <p>
            <strong>مكتبة ما بتستضيفش ملفات كتب.</strong> كل تحميل بيروح لمصدره الرسمي، والنصوص اللي بتتقرأ جوه الموقع
            ملكية عامة وبتتحمّل من مصدرها وقت الطلب. لو كتاب مش متاح قانونًا، بنعرض بياناته وبس ونوجّهك للمصدر.
          </p>
          <p>
            بنحترم robots.txt وشروط كل مصدر، ومفيش أي scraping لموقع بيمنع. المفضلة وقوايم القراءة بتتحفظ في متصفحك من
            غير حساب، ولينك المشاركة بيتخزن على Cloudflare D1 بكود مجهول.
          </p>
          <p>
            <Link href="/" className="section-link">ارجع للرئيسية</Link>
          </p>
        </div>
        <div className="stack-40" />
      </div>
    </Shell>
  );
}
