import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { AskForm } from '@/components/firm-forms';
import { People } from '@/components/people';
import { PriceList } from '@/components/price-list';
import { getAreas, getLawyers } from '@/server/firm';
import { metadataOf } from '@/server/metadata';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string; slug: string }> };

const findArea = async (params: Props['params']) => {
  const language = await languageOf(params);
  const { slug } = await params;
  const areas = await getAreas(language.lang);
  const area = areas.find((each) => each.slug === slug);
  if (!area) notFound();
  return { ...language, areas, area };
};

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, area } = await findArea(params);
  return metadataOf({ lang, path: `/areas/${area.slug}`, title: area.title, description: area.line });
};

export default async function AreaPage({ params }: Props) {
  const { lang, t, areas, area } = await findArea(params);
  const [lawyers, user] = await Promise.all([getLawyers(lang), getUser()]);
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: area.asked.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  };
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faq).replaceAll('<', '\\u003c') }}
      />
      <h1 className="font-display text-6xl font-extrabold sm:text-7xl">{area.title}</h1>
      <p className="mt-3 max-w-2xl text-2xl text-pretty">{area.line}</p>
      <div className="mt-12 grid items-start gap-14 lg:grid-cols-[3fr_2fr]">
        <div className="flex flex-col gap-12">
          <section>
            <h2 className="mb-4 font-display text-3xl font-bold">{t('area.asked')}</h2>
            <dl className="flex flex-col gap-8">
              {area.asked.map(({ question, answer }) => (
                <div key={question}>
                  <dt className="font-display text-xl font-bold text-balance">{question}</dt>
                  <dd className="mt-1.5 max-w-prose text-xl leading-relaxed text-pretty">{answer}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section>
            <h2 className="mb-3 font-display text-3xl font-bold">{t('area.prices')}</h2>
            <PriceList area={area} lang={lang} />
            <p className="border-t border-border pt-3 text-lg text-fg-muted">{t('prices.set')}</p>
          </section>
          <section>
            <h2 className="mb-3 font-display text-3xl font-bold">{t('area.bring')}</h2>
            <ul className="flex list-disc flex-col gap-1.5 ps-6 text-xl marker:text-accent">
              {area.bring.map((each) => (
                <li key={each}>{each}</li>
              ))}
            </ul>
          </section>
        </div>
        <section className="rounded-sm bg-surface p-6 sm:p-8 lg:sticky lg:top-6">
          <h2 className="mb-4 font-display text-2xl font-bold">{t('area.ask')}</h2>
          <AskForm areas={[]} area={area.slug} name={user?.name ?? ''} />
        </section>
      </div>
      <section className="mt-20">
        <h2 className="mb-8 font-display text-3xl font-bold">{t('area.people')}</h2>
        <People
          lawyers={lawyers.filter(({ areas: does }) => does.includes(area.slug))}
          areas={areas}
          lang={lang}
          area={area.slug}
        />
      </section>
    </div>
  );
}
