import type { Metadata } from 'next';
import Link from 'next/link';
import { Inbox } from 'lucide-react';

import { openDesk } from '@/actions/firm';
import { HiddenFields } from '@/components/auth-heading';
import { MatterList } from '@/components/matter-list';
import { cn } from '@/lib/cn';
import { STATUSES } from '@/lib/firm';
import { to } from '@/lib/lang';
import { getAreas, getInbox } from '@/server/firm';
import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';
import { Empty, SubmitButton } from '@/ui';

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ show?: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/desk', title: t('nav.desk'), isPrivate: true });
};

export default async function DeskPage({ params, searchParams }: Props) {
  const { lang, t } = await languageOf(params);
  const [inbox, areas, { show }] = await Promise.all([getInbox(), getAreas(lang), searchParams]);
  if (!inbox.length)
    return (
      <Empty icon={<Inbox />} title={t('desk.empty')} text={t('desk.emptyText')} className="py-28">
        <form action={openDesk}>
          <HiddenFields lang={lang} />
          <SubmitButton size="lg">{t('desk.sit')}</SubmitButton>
        </form>
      </Empty>
    );
  const status = STATUSES.find((each) => each === show) ?? 'new';
  const shown = inbox.filter((matter) => matter.status === status);
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-10 pb-24 sm:px-6">
      <h1 className="font-display text-5xl font-extrabold">{t('nav.desk')}</h1>
      <p className="mt-2 text-lg text-fg-muted">{t('desk.text')}</p>
      <nav aria-label={t('desk.show')} className="my-6 flex flex-wrap gap-1.5">
        {STATUSES.map((each) => (
          <Link
            key={each}
            href={to(lang, `/desk?show=${each}`)}
            aria-current={each === status ? 'page' : undefined}
            className={cn(
              'rounded-sm border-2 px-4 py-2 text-lg font-semibold focus-ring',
              each === status ? 'border-fg bg-fg text-canvas' : 'border-border-strong hover:border-fg',
            )}
          >
            {t(`status.${each}`)}{' '}
            <span className="tabular-nums opacity-85">{inbox.filter((matter) => matter.status === each).length}</span>
          </Link>
        ))}
      </nav>
      {shown.length ? (
        <MatterList matters={shown} areas={areas} base="/desk" lang={lang} />
      ) : (
        <Empty isInside title={t(`desk.none.${status}`)} />
      )}
    </div>
  );
}
