import type { Metadata } from 'next';
import Link from 'next/link';

import { Arch } from '@/components/arch';
import { AskForm } from '@/components/firm-forms';
import { People } from '@/components/people';
import { to } from '@/lib/lang';
import { getAreas, getLawyers } from '@/server/firm';
import { metadataOf } from '@/server/metadata';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';

type Props = { params: Promise<{ lang: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/', title: t('home.title'), description: t('site.description') });
};

export default async function HomePage({ params }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const [areas, lawyers, user] = await Promise.all([getAreas(lang), getLawyers(lang), getUser()]);
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-x-12 gap-y-14 px-4 pt-10 pb-20 sm:px-6 lg:grid-cols-[5fr_7fr] lg:pt-14">
        <div>
          <h1 className="font-display text-5xl leading-[1.08] font-extrabold sm:text-[3.6rem]">
            {t('home.title')
              .split(/(?<=\.) /)
              .map((line) => (
                <span key={line} className="block">
                  {line}{' '}
                </span>
              ))}
          </h1>
          <p className="mt-5 max-w-md text-2xl text-pretty">{t('home.text')}</p>
          <p className="mt-4 max-w-md text-lg text-pretty text-fg-muted">{t('home.how')}</p>
        </div>
        <Arch areas={areas} lang={lang} keyLabel={t('home.key')}>
          <AskForm areas={areas.map(({ slug, title }) => ({ slug, title }))} name={user?.name ?? ''} />
        </Arch>
      </section>

      <section className="bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="mb-10 max-w-xl font-display text-4xl font-bold text-balance">{t('home.areas')}</h2>
          <ul className="grid gap-x-10 md:grid-cols-2">
            {areas.map((area) => (
              <li key={area.slug} className="border-t border-border">
                <Link
                  href={to(lang, `/areas/${area.slug}`)}
                  className="group flex h-full items-baseline justify-between gap-6 py-5 focus-ring"
                >
                  <span>
                    <span className="block font-display text-2xl font-bold decoration-2 underline-offset-4 group-hover:underline">
                      {area.title}
                    </span>
                    <span className="block text-lg text-pretty text-fg-muted">{area.line}</span>
                  </span>
                  <span className="shrink-0 text-lg">
                    {t('home.from', { price: formats.money(Math.min(...area.prices.map(({ cents }) => cents))) })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="mb-10 max-w-xl font-display text-4xl font-bold text-balance">{t('home.people')}</h2>
        <People lawyers={lawyers} areas={areas} lang={lang} />
      </section>
    </>
  );
}
