import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ReplyForm } from '@/components/firm-forms';
import { Thread } from '@/components/thread';
import { to } from '@/lib/lang';
import { getAreas, getMatters } from '@/server/firm';
import { metadataOf } from '@/server/metadata';
import { requireUser } from '@/server/user';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string; code: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/matters', title: t('nav.matters'), isPrivate: true });
};

export default async function MatterPage({ params }: Props) {
  const { lang, t } = await languageOf(params);
  const { code } = await params;
  await requireUser(lang, `/matters/${code}`);
  const matter = (await getMatters()).find((each) => each.code === code);
  if (!matter) notFound();
  const area = (await getAreas(lang)).find(({ slug }) => slug === matter.area);
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-8 pb-24 sm:px-6">
      <Link href={to(lang, '/matters')} className="text-lg underline underline-offset-4 focus-ring">
        {t('nav.matters')}
      </Link>
      <h1 className="mt-3 font-display text-4xl font-extrabold">{t('thread.title', { area: area?.title ?? '' })}</h1>
      <p className="mt-1 mb-8 text-lg text-pretty text-fg-muted">
        {t(`thread.${matter.status}`)} {t('thread.code', { code })}
      </p>
      <Thread matter={matter} lang={lang} />
      <section className="mt-8 rounded-sm bg-surface p-5 sm:p-6">
        <ReplyForm matter={code} from="client" author={matter.name} />
      </section>
      {matter.status === 'new' && (
        <p className="mt-8 border-s-4 border-accent ps-4 text-lg text-pretty">
          {t('thread.sample')}{' '}
          <Link href={to(lang, '/desk')} className="font-semibold text-accent underline underline-offset-4 focus-ring">
            {t('thread.toDesk')}
          </Link>
        </p>
      )}
    </div>
  );
}
