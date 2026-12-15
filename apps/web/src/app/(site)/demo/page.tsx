import { auth } from '@/server/auth';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { SummaryDemo } from './summary-demo';
import { PRIVATE } from '@/lib/seo';

export const metadata = PRIVATE;

export const dynamic = 'force-dynamic';

export default async function DemoPage() {
  const session = await auth();
  if (!session) redirect('/signin?callbackUrl=/demo');
  const t = await getTranslations('Demo');
  return (
    <main className="mx-auto max-w-6xl px-5 pt-12 pb-[var(--section-gap)] sm:px-8">
      <h1 className="text-2xl sm:text-3xl">{t('title')}</h1>
      <p className="mt-3 max-w-[65ch] text-muted-foreground">{t('description')}</p>
      <SummaryDemo />
    </main>
  );
}
