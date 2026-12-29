import type { Metadata } from 'next';

import { People } from '@/components/people';
import { getAreas, getLawyers } from '@/server/firm';
import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/people', title: t('people.title'), description: t('people.text') });
};

export default async function PeoplePage({ params }: Props) {
  const { lang, t } = await languageOf(params);
  const [areas, lawyers] = await Promise.all([getAreas(lang), getLawyers(lang)]);
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6">
      <h1 className="max-w-3xl font-display text-5xl font-extrabold text-balance sm:text-6xl">{t('people.title')}</h1>
      <p className="mt-4 mb-14 max-w-2xl text-2xl text-pretty">{t('people.text')}</p>
      <People lawyers={lawyers} areas={areas} lang={lang} />
    </div>
  );
}
