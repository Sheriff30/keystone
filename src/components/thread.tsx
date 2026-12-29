import { cn } from '@/lib/cn';
import type { Matter } from '@/lib/firm';
import type { Lang } from '@/lib/lang';
import { languageOf } from '@/server/words';

/** What was said, by whom. The firm's side is on paper of its own. */
export async function Thread({ matter, lang }: { matter: Matter; lang: Lang }) {
  const { t, formats } = await languageOf(Promise.resolve({ lang }));
  return (
    <ol className="flex flex-col gap-4">
      {matter.messages.map((message) => (
        <li
          key={message.id}
          className={cn(
            'max-w-2xl rounded-sm p-5',
            message.isFirm ? 'ms-auto w-full bg-accent text-accent-fg sm:w-11/12' : 'w-full bg-surface sm:w-11/12',
          )}
        >
          <p className="mb-2 flex flex-wrap justify-between gap-x-4 text-base">
            <strong>
              <bdi>{message.author}</bdi>
              {message.isFirm && `, ${t('site.name')}`}
            </strong>
            <span className="opacity-85">{formats.date(message.sentAt, 'moment')}</span>
          </p>
          <p dir="auto" className="text-lg leading-relaxed text-pretty whitespace-pre-line">
            {message.body}
          </p>
        </li>
      ))}
    </ol>
  );
}
