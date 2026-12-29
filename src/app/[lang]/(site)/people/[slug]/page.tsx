import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { BookForm } from '@/components/firm-forms';
import { StoneLetters } from '@/components/stone-letters';
import { getAreas, getDiary, getLawyers } from '@/server/firm';
import { metadataOf } from '@/server/metadata';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string; slug: string }>; searchParams: Promise<{ about?: string }> };

const findLawyer = async (params: Props['params']) => {
  const language = await languageOf(params);
  const { slug } = await params;
  const lawyer = (await getLawyers(language.lang)).find((each) => each.slug === slug);
  if (!lawyer) notFound();
  return { ...language, lawyer };
};

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, lawyer } = await findLawyer(params);
  return metadataOf({ lang, path: `/people/${lawyer.slug}`, title: lawyer.name, description: lawyer.text });
};

export default async function LawyerPage({ params, searchParams }: Props) {
  const { lang, t, lawyer } = await findLawyer(params);
  const [areas, slots, user, { about }] = await Promise.all([
    getAreas(lang),
    getDiary(lawyer.slug),
    getUser(),
    searchParams,
  ]);
  return (
    <div className="mx-auto grid max-w-6xl items-start gap-12 px-4 pt-10 pb-24 sm:px-6 lg:grid-cols-[2fr_3fr] lg:gap-16">
      <div>
        <StoneLetters name={lawyer.name} className="w-44 text-6xl" />
        <h1 className="mt-6 font-display text-5xl font-extrabold text-balance">{lawyer.name}</h1>
        <p className="mt-3 max-w-md text-2xl text-pretty">{lawyer.text}</p>
      </div>
      <section className="min-w-0 rounded-sm bg-surface p-6 sm:p-8">
        <h2 className="font-display text-3xl font-bold">{t('book.title')}</h2>
        <p className="mt-1 mb-6 text-lg text-pretty text-fg-muted">{t('book.text')}</p>
        <BookForm
          lawyer={lawyer}
          areas={areas.map(({ slug, title }) => ({ slug, title }))}
          slots={slots}
          name={user?.name ?? ''}
          area={lawyer.areas.find((each) => each === about)}
        />
      </section>
    </div>
  );
}
