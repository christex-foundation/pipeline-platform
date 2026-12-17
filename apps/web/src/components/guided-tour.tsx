'use client';

import type { DriveStep, Driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { CircleHelp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import styles from './guided-tour.module.css';

export type GuidedTourStep = {
  target?: string;
  copy: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
};

export function GuidedTour({
  namespace,
  tourKey,
  steps,
  autoStart,
  claim,
  buttonLabel,
}: {
  namespace: string;
  tourKey: string;
  steps: readonly GuidedTourStep[];
  autoStart: boolean;
  claim: () => Promise<boolean>;
  buttonLabel?: string;
}) {
  const t = useTranslations(namespace);
  const driverRef = useRef<Driver | null>(null);
  const loading = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const claimPromises = useRef(new Map<string, Promise<boolean>>());
  const autoStarted = useRef(new Set<string>());
  const currentKey = useRef(tourKey);
  currentKey.current = tourKey;

  const run = useCallback(async () => {
    if (driverRef.current || loading.current) return;
    loading.current = true;
    const key = tourKey;
    try {
      const { driver } = await import('driver.js');
      if (currentKey.current !== key || driverRef.current) return;
      const driverSteps: DriveStep[] = steps.flatMap((step) => {
        const element = step.target
          ? [...document.querySelectorAll(step.target)].find((candidate) => candidate.getClientRects().length)
          : undefined;
        if (step.target && !element) return [];
        return [
          {
            ...(element ? { element } : {}),
            popover: {
              title: t(`${step.copy}.title`),
              description: t(`${step.copy}.body`),
              ...(step.side ? { side: step.side } : {}),
              onPopoverRender: ({ footerButtons }, { driver: active }) => {
                const skip = document.createElement('button');
                skip.type = 'button';
                skip.className = styles.skip ?? '';
                skip.textContent = t('skip');
                skip.addEventListener('click', () => active.destroy());
                footerButtons.prepend(skip);
              },
            },
          },
        ];
      });
      if (!driverSteps.length) return;
      const active = driver({
        animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        allowClose: true,
        allowKeyboardControl: true,
        allowPageInteraction: true,
        overlayClickBehavior: 'close',
        overlayOpacity: 0.58,
        stagePadding: 5,
        stageRadius: 9,
        popoverClass: styles.popover,
        showProgress: true,
        closeBtnLabel: t('close'),
        nextBtnText: t('next'),
        prevBtnText: t('back'),
        doneBtnText: t('done'),
        steps: driverSteps,
        onDestroyed: () => {
          driverRef.current = null;
          if (restoreFocus.current) queueMicrotask(() => trigger.current?.focus());
        },
      });
      driverRef.current = active;
      active.drive();
    } finally {
      loading.current = false;
    }
  }, [steps, t, tourKey]);

  useEffect(() => {
    if (!autoStart || autoStarted.current.has(tourKey)) return;
    let mounted = true;
    const pending = claimPromises.current.get(tourKey) ?? claim();
    claimPromises.current.set(tourKey, pending);
    void pending
      .then((claimed) => {
        if (!mounted || !claimed || autoStarted.current.has(tourKey)) return;
        autoStarted.current.add(tourKey);
        return run();
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
      driverRef.current?.destroy();
    };
  }, [autoStart, claim, run, tourKey]);

  useEffect(() => () => driverRef.current?.destroy(), []);

  return buttonLabel ? (
    <Button
      ref={trigger}
      type="button"
      variant="ghost"
      size="sm"
      onClick={() => {
        restoreFocus.current = true;
        void run();
      }}
    >
      <CircleHelp aria-hidden />
      {buttonLabel}
    </Button>
  ) : null;
}
