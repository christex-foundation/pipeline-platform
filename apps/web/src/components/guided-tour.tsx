'use client';

import type { DriveStep, Driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { CircleHelp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { GuidedTourStep } from '@/lib/tour-steps';
import styles from './guided-tour.module.css';

export function visibleTourTarget(selector: string) {
  return [...document.querySelectorAll<HTMLElement>(selector)].find((element) => {
    const { width, height } = element.getBoundingClientRect();
    return width > 0 && height > 0 && getComputedStyle(element).visibility === 'visible';
  });
}

export function GuidedTour({
  tourKey,
  steps,
  autoStart,
  claim,
}: {
  tourKey: string;
  steps: readonly GuidedTourStep[];
  autoStart: boolean;
  claim: () => Promise<boolean>;
}) {
  const workspace = useTranslations('Workspace.tour');
  const project = useTranslations('Project.tour');
  const t = tourKey === 'workspace' ? workspace : project;
  const controls = useTranslations('TourControls');
  const driverRef = useRef<Driver | null>(null);
  const [suppressed, setSuppressed] = useState(false);
  const loading = useRef(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const claimPromises = useRef(new Map<string, Promise<boolean>>());
  const autoStarted = useRef(new Set<string>());

  const run = useCallback(async () => {
    if (driverRef.current || loading.current) return;
    loading.current = true;
    try {
      const { driver } = await import('driver.js');
      if (!trigger.current?.isConnected || driverRef.current) return;
      const driverSteps: DriveStep[] = steps.flatMap((step) => {
        const element = visibleTourTarget(step.target);
        if (!element) return [];
        return [
          {
            element,
            popover: {
              title: t(`${step.copy}.title`),
              description: t(`${step.copy}.body`),
              ...(step.side ? { side: step.side } : {}),
            },
          },
        ];
      });
      if (!driverSteps.length) return;
      const active = driver({
        animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        smoothScroll: false,
        allowClose: true,
        allowKeyboardControl: true,
        allowPageInteraction: true,
        overlayClickBehavior: 'close',
        overlayOpacity: 0.58,
        stagePadding: 5,
        stageRadius: 9,
        popoverClass: styles.popover,
        showProgress: true,
        progressText: controls('progress', { current: '{{current}}', total: '{{total}}' }),
        onPopoverRender: ({ wrapper, description, footerButtons, progress }, { driver: active }) => {
          // Driver labels the dialog with its title. Include the visible position in its description.
          progress.id = 'tour-progress';
          wrapper.setAttribute('aria-describedby', [progress.id, description.id].join(' '));
          const skip = document.createElement('button');
          skip.type = 'button';
          skip.className = styles.skip ?? '';
          skip.textContent = controls('skip');
          skip.addEventListener('click', () => active.destroy());
          footerButtons.prepend(skip);
          if (!restoreFocus.current) {
            const dismiss = document.createElement('button');
            dismiss.type = 'button';
            dismiss.className = styles.dismiss ?? '';
            dismiss.textContent = controls('dismiss');
            dismiss.addEventListener('click', () => active.destroy());
            description.after(dismiss);
          }
        },
        closeBtnLabel: controls('close'),
        nextBtnText: controls('next'),
        prevBtnText: controls('back'),
        doneBtnText: controls('done'),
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
  }, [controls, steps, t]);

  useEffect(() => {
    if (autoStarted.current.has(tourKey)) return;
    let mounted = true;
    const pending = autoStart ? (claimPromises.current.get(tourKey) ?? claim()) : Promise.resolve(false);
    if (autoStart) claimPromises.current.set(tourKey, pending);
    void pending
      .then((claimed) => {
        if (!mounted) return;
        setSuppressed(!claimed);
        if (!claimed || autoStarted.current.has(tourKey)) return;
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

  return (
    <Button
      ref={trigger}
      aria-haspopup="dialog"
      data-tour-suppressed={suppressed}
      type="button"
      variant="ghost"
      size="sm"
      onClick={() => {
        autoStarted.current.add(tourKey);
        restoreFocus.current = true;
        void run();
      }}
    >
      <CircleHelp aria-hidden />
      {t('open')}
    </Button>
  );
}
