import Link from 'next/link';

import { type Lang, to } from '@/lib/lang';
import { getInbox, getMatters, getMeetings } from '@/server/firm';
import { getUser } from '@/server/user';
import { languageOf } from '@/server/words';

import { AccountMenu } from './account-menu';
import { LanguageLink } from './language-link';
import { Logo } from './logo';
import { ThemeToggle } from './theme-toggle';

export async function SiteHeader({ lang }: { lang: Lang }) {
  const { t } = await languageOf(Promise.resolve({ lang }));
  const [user, matters, meetings, inbox] = await Promise.all([getUser(), getMatters(), getMeetings(), getInbox()]);
  const links = [
    { path: '/prices', key: 'nav.prices', count: 0 },
    { path: '/people', key: 'nav.people', count: 0 },
    { path: '/matters', key: 'nav.matters', count: matters.length },
    { path: '/meetings', key: 'nav.meetings', count: meetings.length },
    { path: '/desk', key: 'nav.desk', count: inbox.filter(({ status }) => status === 'new').length },
  ];
  return (
    <header>
      <a href="#main" className="sr-only z-50 bg-surface p-3 focus-ring focus:not-sr-only focus:absolute">
        {t('site.skip')}
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 px-4 py-3 sm:px-6">
        <Logo lang={lang} name={t('site.name')} />
        <nav
          aria-label={t('site.main')}
          className="scrollbar-none flex items-center overflow-x-auto max-lg:order-4 max-lg:-mx-4 max-lg:w-[calc(100%+2rem)] max-lg:px-1.5 lg:ms-4"
        >
          {links.map(({ path, key, count }) => (
            <Link
              key={path}
              href={to(lang, path)}
              className="flex items-center gap-1.5 rounded-sm px-2.5 py-2 text-lg whitespace-nowrap focus-ring hover:bg-hover"
            >
              {t(key)}
              {count > 0 && (
                <span
                  key={count}
                  className="flex h-5 min-w-5 animate-in items-center justify-center rounded-sm bg-accent px-1 text-xs font-bold text-accent-fg tabular-nums zoom-in-50"
                >
                  {count}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex items-center">
          <LanguageLink />
          <ThemeToggle />
          <div className="ms-2">
            <AccountMenu user={user} />
          </div>
        </div>
      </div>
    </header>
  );
}
