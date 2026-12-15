'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { useAction } from '@/lib/use-action';

const TYPES = ['NGO', 'GOVERNMENT', 'COMPANY', 'ACADEMIC', 'FUNDER', 'OTHER'];
const label = 'block text-sm font-medium';

export default function NewOrg() {
  const t = useTranslations('Orgs');
  const router = useRouter();
  const { run, busy, error } = useAction();
  return (
    <main className="max-w-2xl">
      <header className="space-y-2 border-b border-border pb-6">
        <h1 className="text-2xl font-semibold sm:text-3xl">{t('new')}</h1>
        <p className="max-w-[60ch] text-muted-foreground">{t('newHelp')}</p>
      </header>
      <form
        className="space-y-7 pt-8"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          const website = String(fd.get('website') || '');
          const description = String(fd.get('description') || '');
          const org = await run(
            () =>
              api<{ id: string }>('/api/v1/orgs', {
                method: 'POST',
                body: {
                  name: String(fd.get('name')),
                  type: String(fd.get('type')),
                  ...(website ? { website } : {}),
                  ...(description ? { description } : {}),
                },
              }),
            { refresh: false },
          );
          if (org) router.push(`/workspace/orgs/${org.id}`);
        }}
      >
        <div className="space-y-1.5">
          <label htmlFor="org-name" className={label}>
            {t('name')}
          </label>
          <input id="org-name" name="name" required minLength={2} maxLength={120} className="field w-full" />
        </div>
        <fieldset>
          <legend className={`${label} mb-2.5`}>{t('type')}</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {TYPES.map((x, i) => (
              <label
                key={x}
                className="flex cursor-pointer items-center gap-2.5 rounded-control border border-border px-3 py-2.5 text-sm transition-colors duration-(--dur-micro) hover:border-ink-3 has-checked:border-field has-checked:bg-paper-3 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus"
              >
                <input
                  type="radio"
                  name="type"
                  value={x}
                  required
                  defaultChecked={i === 0}
                  className="size-4 accent-[var(--color-signal)]"
                />
                {t(`types.${x}`)}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="space-y-1.5">
          <label htmlFor="org-web" className={label}>
            {t('website')}
          </label>
          <input id="org-web" name="website" type="url" placeholder="https://" className="field w-full" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="org-desc" className={label}>
            {t('description')}
          </label>
          <textarea
            id="org-desc"
            name="description"
            rows={4}
            maxLength={2000}
            className="field h-auto w-full py-2"
          />
        </div>
        <FormError code={error} />
        <div className="border-t border-border pt-6">
          <Button type="submit" size="lg" disabled={busy}>
            {t('create')}
          </Button>
        </div>
      </form>
    </main>
  );
}
