import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { MorsePattern } from '@/components/brand/morse-pattern';
import { buttonVariants } from '@/components/ui/button';

/** Dit, looking puzzled in its pipes, and two ways back. The page around it supplies the header and footer. */
export async function NotFoundBody() {
  const t = await getTranslations('NotFound');
  return (
    <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:py-24">
      <div className="space-y-5">
        <p className="font-mono text-sm text-muted-foreground">404</p>
        <h1 className="text-4xl font-medium tracking-[-0.02em] text-balance sm:text-5xl">{t('title')}</h1>
        <p className="max-w-[48ch] text-lg text-muted-foreground">{t('body')}</p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/" className={buttonVariants({ size: 'lg' })}>
            {t('home')}
          </Link>
          <Link href="/explore" className={buttonVariants({ variant: 'outline', size: 'lg' })}>
            {t('explore')}
            <ArrowRight aria-hidden data-icon="inline-end" className="size-4" />
          </Link>
        </div>
      </div>
      <MorsePattern
        seed={404}
        mood="concerned"
        cols={10}
        rows={7}
        density={0.6}
        className="mx-auto w-full max-w-md lg:max-w-none"
      />
    </div>
  );
}
