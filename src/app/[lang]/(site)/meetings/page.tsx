import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays } from 'lucide-react';

import { CallOff } from '@/components/firm-forms';
import { to } from '@/lib/lang';
import { getAreas, getLawyers, getMeetings } from '@/server/firm';
import { metadataOf } from '@/server/metadata';
import { languageOf } from '@/server/words';
import { Alert, buttonLook, Empty } from '@/ui';

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<{ booked?: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
  const { lang, t } = await languageOf(params);
  return metadataOf({ lang, path: '/meetings', title: t('nav.meetings'), isPrivate: true });
};

export default async function MeetingsPage({ params, searchParams }: Props) {
  const { lang, t, formats } = await languageOf(params);
  const [meetings, lawyers, areas] = await Promise.all([getMeetings(), getLawyers(lang), getAreas(lang)]);
  if (!meetings.length)
    return (
      <Empty icon={<CalendarDays />} title={t('meetings.empty')} text={t('meetings.emptyText')} className="py-28">
        <Link href={to(lang, '/people')} className={buttonLook({ size: 'lg' })}>
          {t('meetings.find')}
        </Link>
      </Empty>
    );
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pt-10 pb-24 sm:px-6">
      <h1 className="mb-6 font-display text-5xl font-extrabold">{t('nav.meetings')}</h1>
      {(await searchParams).booked && <Alert tone="success">{t('meetings.booked')}</Alert>}
      <ul className="mt-4 flex flex-col gap-3">
        {meetings.map((meeting) => {
          const area = areas.find(({ slug }) => slug === meeting.area);
          return (
            <li key={meeting.id} className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-sm bg-surface p-6">
              <p className="font-display text-4xl font-bold tabular-nums">{meeting.at}</p>
              <div className="min-w-0 grow">
                <p className="text-xl font-semibold">{formats.date(meeting.day, 'weekday')}</p>
                <p className="text-lg">
                  {lawyers.find(({ slug }) => slug === meeting.lawyer)?.name}, {area?.title}
                </p>
                <p className="text-fg-muted">{t('meetings.where', { code: meeting.code })}</p>
                {area && (
                  <p className="mt-2 text-lg text-pretty">
                    {t('meetings.bring', { what: area.bring.join(lang === 'ar' ? '، ' : ', ') })}
                  </p>
                )}
              </div>
              <CallOff id={meeting.id} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
