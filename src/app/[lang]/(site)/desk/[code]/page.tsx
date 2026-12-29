import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ReplyForm, StatusButton } from '@/components/firm-forms';
import { PriceList } from '@/components/price-list';
import { Thread } from '@/components/thread';
import { to } from '@/lib/lang';
import { getAreas, getInbox, getLawyers } from '@/server/firm';
import { metadataOf } from '@/server/metadata';
import { requireUser } from '@/server/user';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string; code: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/desk', title: t('nav.desk'), isPrivate: true });
};

export default async function DeskMatterPage({ params }: Props) {
  const { lang, t } = await languageOf(params);
  const { code } = await params;
  await requireUser(lang, `/desk/${code}`);
  const [inbox, areas, lawyers] = await Promise.all([getInbox(), getAreas(lang), getLawyers(lang)]);
  const matter = inbox.find((each) => each.code === code);
  const area = areas.find(({ slug }) => slug === matter?.area);
  if (!matter || !area) notFound();
  // Whoever does this kind of work signs first.
  const people = [...lawyers]
    .sort((a, b) => Number(b.areas.includes(area.slug)) - Number(a.areas.includes(area.slug)))
    .map(({ name }) => name);
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-24 sm:px-6">
      <Link href={to(lang, '/desk')} className="text-lg underline underline-offset-4 focus-ring">
        {t('nav.desk')}
      </Link>
      <div className="mt-3 mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-4xl font-extrabold">
          <bdi>{matter.name}</bdi>
        </h1>
        <StatusButton matter={code} status={matter.status} />
      </div>
      <div className="grid items-start gap-10 lg:grid-cols-[3fr_2fr]">
        <div>
          <Thread matter={matter} lang={lang} />
          <section className="mt-6 rounded-sm bg-surface p-5 sm:p-6">
            <ReplyForm
              matter={code}
              from="firm"
              author={people[0] ?? ''}
              people={people}
              starts={[t('desk.start1'), t('desk.start2'), t('desk.start3')]}
            />
          </section>
        </div>
        <aside className="lg:sticky lg:top-6">
          <h2 className="mb-2 font-display text-2xl font-bold">{area.title}</h2>
          <PriceList area={area} lang={lang} />
          <h2 className="mt-8 mb-2 font-display text-2xl font-bold">{t('desk.said')}</h2>
          <dl className="flex flex-col gap-4 text-lg">
            {area.asked.map(({ question, answer }) => (
              <div key={question}>
                <dt className="font-semibold">{question}</dt>
                <dd className="text-pretty text-fg-muted">{answer}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </div>
    </div>
  );
}
