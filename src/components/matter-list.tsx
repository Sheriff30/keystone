import Link from 'next/link';

import { cn } from '@/lib/cn';
import { type Area, lastOf, type Matter } from '@/lib/firm';
import { type Lang, to } from '@/lib/lang';
import { languageOf } from '@/server/words';

export async function MatterList({
  matters,
  areas,
  base,
  lang,
}: {
  matters: Matter[];
  areas: Area[];
  base: string;
  lang: Lang;
}) {
  const { t, formats } = await languageOf(Promise.resolve({ lang }));
  const now = new Date().getTime();
  return (
    <ul className="overflow-hidden rounded-sm bg-surface">
      {matters.map((matter) => {
        const last = lastOf(matter);
        return (
          <li key={matter.code} className="border-b border-border last:border-0">
            <Link
              href={to(lang, `${base}/${matter.code}`)}
              className="focus-ring-inset grid gap-x-6 gap-y-1 px-5 py-4 hover:bg-hover sm:grid-cols-[11rem_1fr_auto]"
            >
              <span>
                <bdi className={cn('block text-lg', matter.status === 'new' && 'font-bold')}>{matter.name}</bdi>
                <span className="text-fg-muted">{areas.find(({ slug }) => slug === matter.area)?.title}</span>
              </span>
              <bdi className="line-clamp-2 text-lg">{last?.body}</bdi>
              <span className="flex gap-4 text-base sm:flex-col sm:items-end sm:gap-1">
                <span
                  className={cn(
                    'rounded-sm px-2',
                    matter.status === 'new' ? 'bg-accent font-semibold text-accent-fg' : 'border border-border-strong',
                  )}
                >
                  {t(`status.${matter.status}`)}
                </span>
                {last && <span className="text-fg-muted">{formats.ago(last.sentAt, now)}</span>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
