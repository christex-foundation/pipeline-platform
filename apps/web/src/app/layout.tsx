import type { Metadata } from 'next';
import { Hanken_Grotesk, Martian_Mono } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { DitWatcher } from '@/components/brand/dit-watcher';
import { SignalField } from '@/components/brand/signal-field';
import { PointerFx } from '@/components/pointer-fx';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { pickClientMessages } from '@/i18n/client-namespaces';
import { siteUrl } from '@/lib/seo';
import { cn } from '@/lib/utils';
import './globals.css';

// Self-hosted at build time by next/font: no request to Google from the visitor's browser.
const martian = Martian_Mono({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-martian' });
const hanken = Hanken_Grotesk({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-hanken' });

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Meta.home');
  return {
    metadataBase: siteUrl(),
    // Pages give their own name; the template adds the brand. The home page uses an absolute title.
    title: { default: t('title'), template: '%s · Raydr' },
    description: t('description'),
    applicationName: 'Raydr',
    twitter: { card: 'summary_large_image' },
  };
}
// The browser bar takes the page's paper: cotton by day, indigo at night.
export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F2ECE0' },
    { media: '(prefers-color-scheme: dark)', color: '#17204A' },
  ],
  colorScheme: 'light dark' as const,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations('Nav');
  return (
    <html lang={await getLocale()} className={cn('font-sans', martian.variable, hanken.variable)}>
      <body className="flex min-h-dvh flex-col bg-background text-foreground antialiased">
        <SignalField />
        <NextIntlClientProvider messages={pickClientMessages(await getMessages())}>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
          >
            {t('skip')}
          </a>
          {children}
          <DitWatcher />
          <PointerFx />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
