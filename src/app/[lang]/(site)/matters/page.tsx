import type { Metadata } from 'next';
import Link from 'next/link';
import { MessageSquareText } from 'lucide-react';

import { MatterList } from '@/components/matter-list';
import { to } from '@/lib/lang';
import { getAreas, getMatters } from '@/server/firm';
import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';
import { buttonLook, Empty } from '@/ui';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/matters', title: t('nav.matters'), isPrivate: true });
};

export default async function MattersPage({ params }: Props) {
  const { lang, t } = await languageOf(params);
  const [matters, areas] = await Promise.all([getMatters(), getAreas(lang)]);
  if (!matters.length)
    return (
      <Empty icon={<MessageSquareText />} title={t('matters.empty')} text={t('matters.emptyText')} className="py-28">
        <Link href={to(lang, '/')} className={buttonLook({ size: 'lg' })}>
          {t('matters.ask')}
        </Link>
      </Empty>
    );
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-10 pb-24 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-5xl font-extrabold">{t('nav.matters')}</h1>
        <Link href={to(lang, '/')} className={buttonLook()}>
          {t('matters.ask')}
        </Link>
      </div>
      <MatterList matters={matters} areas={areas} base="/matters" lang={lang} />
    </div>
  );
}
