import { currentActor } from '@/server/actor';
import { getContainer } from '@/server/container';
import { AdminPage, guarded, Panel, STEP_UP, StepUpPage } from '../../ui';
import { BLANK_ENTRY, EntryForm } from '../entry-form';
import { playbookMessages } from '../shared';

export default async function NewPlaybookEntryPage() {
  const { t, messages } = await playbookMessages();
  // Asks for the second-factor step before the form, not after it is filled in.
  const ok = await guarded(async () => getContainer().services.playbook.overview(await currentActor()));
  if (ok === STEP_UP) return <StepUpPage title={t('new')} />;
  return (
    <AdminPage title={t('new')} lede={t('newLede')} back={{ href: '/admin/playbook', label: t('title') }}>
      <Panel>
        <EntryForm initial={BLANK_ENTRY} messages={messages} />
      </Panel>
    </AdminPage>
  );
}
