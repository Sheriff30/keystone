import type { Metadata } from 'next';
import Link from 'next/link';

import { PriceList } from '@/components/price-list';
import { to } from '@/lib/lang';
import { getAreas } from '@/server/firm';
import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/prices', title: t('prices.title'), description: t('prices.text') });
};

export default async function PricesPage({ params }: Props) {
  const { lang, t } = await languageOf(params);
  const areas = await getAreas(lang);
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 pb-24 sm:px-6">
      <h1 className="max-w-3xl font-display text-5xl font-extrabold text-balance sm:text-6xl">{t('prices.title')}</h1>
      <p className="mt-4 max-w-2xl text-2xl text-pretty">{t('prices.text')}</p>
      <div className="mt-14 grid gap-x-14 gap-y-12 md:grid-cols-2">
        {areas.map((area) => (
          <section key={area.slug}>
            <h2 className="mb-2 font-display text-3xl font-bold">
              <Link
                href={to(lang, `/areas/${area.slug}`)}
                className="decoration-2 underline-offset-4 focus-ring hover:underline"
              >
                {area.title}
              </Link>
            </h2>
            <PriceList area={area} lang={lang} />
          </section>
        ))}
      </div>
      <p className="mt-12 max-w-prose text-xl text-pretty text-fg-muted">{t('prices.set')}</p>
    </div>
  );
}
