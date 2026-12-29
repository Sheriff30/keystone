import type { Lang } from '@/lib/lang';
import { languageOf } from '@/server/words';

export async function SiteFooter({ lang }: { lang: Lang }) {
  const { t } = await languageOf(Promise.resolve({ lang }));
  return (
    <footer className="mt-auto bg-[#4d0b17] text-[#fff]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-baseline justify-between gap-6 px-4 py-12 sm:px-6">
        <p className="max-w-lg font-display text-2xl font-bold text-balance">{t('footer.last')}</p>
        <p className="max-w-sm text-lg text-[#f3cfd1]">{t('footer.sample')}</p>
      </div>
      <p lang="en" dir="ltr" className="mx-auto max-w-7xl px-4 pb-6 text-center text-base">
        Made with love by Sherif Fouad
      </p>
    </footer>
  );
}
