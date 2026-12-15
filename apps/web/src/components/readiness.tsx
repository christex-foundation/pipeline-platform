import { useTranslations } from 'next-intl';
import { ReadinessSignal } from './brand/readiness-signal';
import { CountUp } from './motion';

/**
 * Readiness is Raydr's internal assessment and is always labelled so; it is never DPG recognition. Shown as the
 * Morse signal (one dot per check met) beside the count in words.
 */
export function Readiness({
  metCount,
  readiness,
  compact = false,
}: {
  metCount: number;
  readiness: number;
  compact?: boolean;
}) {
  const t = useTranslations('Readiness');
  const meter = {
    role: 'meter',
    'aria-label': t('meter'),
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': readiness,
    'aria-valuetext': t('count', { met: metCount, total: 9 }),
  } as const;
  if (compact)
    return (
      <div {...meter} className="text-sm">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-muted-foreground">{t('count', { met: metCount, total: 9 })}</span>
          <span className="font-display text-signal-text" data-num>
            {readiness}%
          </span>
        </div>
        <ReadinessSignal met={metCount} className="mt-2.5 h-2 gap-1" />
      </div>
    );
  return (
    <div {...meter}>
      <ReadinessSignal met={metCount} className="h-3 gap-1.5 sm:h-4 sm:gap-2.5" />
      <div className="mt-5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="font-display text-xl">{t('count', { met: metCount, total: 9 })}</p>
        <p className="font-display text-xl text-signal-text" data-num>
          <CountUp value={readiness} suffix="%" />
        </p>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{t('label')}</p>
    </div>
  );
}
