import Link from 'next/link';

import { type Area, daysOf, type Lawyer } from '@/lib/firm';
import { type Lang, to } from '@/lib/lang';
import { getDiary } from '@/server/firm';
import { languageOf } from '@/server/words';

import { StoneLetters } from './stone-letters';

/** Who works here, and when they could see you. */
export async function People({
  lawyers,
  areas,
  lang,
  area,
}: {
  lawyers: Lawyer[];
  areas: Area[];
  lang: Lang;
  area?: string;
}) {
  const { t, formats } = await languageOf(Promise.resolve({ lang }));
  const free = await Promise.all(lawyers.map(async ({ slug }) => daysOf(await getDiary(slug))[0]));
  return (
    <ul className="grid gap-x-10 gap-y-10 md:grid-cols-2">
      {lawyers.map((lawyer, index) => {
        const next = free[index];
        const at = next?.hours.find(({ isFree }) => isFree)?.at;
        return (
          <li key={lawyer.slug}>
            <Link
              href={to(lang, `/people/${lawyer.slug}${area ? `?about=${area}` : ''}`)}
              className="group flex gap-5 focus-ring"
            >
              <StoneLetters
                name={lawyer.name}
                className="w-28 shrink-0 self-start transition-transform group-hover:-translate-y-1.5"
              />
              <span className="min-w-0">
                <span className="block font-display text-2xl font-bold decoration-2 underline-offset-4 group-hover:underline">
                  {lawyer.name}
                </span>
                <span className="block text-lg text-fg-muted">
                  {areas
                    .filter(({ slug }) => lawyer.areas.includes(slug))
                    .map(({ title }) => title)
                    .join(lang === 'ar' ? '، ' : ', ')}
                </span>
                <span className="mt-1 block text-lg text-pretty">{lawyer.text}</span>
                {next && at && (
                  <span className="mt-2 block text-lg font-semibold text-accent">
                    {t('people.next', { day: formats.date(next.day, 'weekday'), at })}
                  </span>
                )}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
