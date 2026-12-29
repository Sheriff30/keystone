import type { Area } from '@/lib/firm';
import type { Lang } from '@/lib/lang';
import { languageOf } from '@/server/words';

export async function PriceList({ area, lang }: { area: Area; lang: Lang }) {
  const { formats } = await languageOf(Promise.resolve({ lang }));
  return (
    <dl>
      {area.prices.map(({ text, cents }) => (
        <div key={text} className="flex items-baseline justify-between gap-6 border-t border-border py-3 text-lg">
          <dt className="text-pretty">{text}</dt>
          <dd className="shrink-0 font-display text-xl font-bold">{formats.money(cents)}</dd>
        </div>
      ))}
    </dl>
  );
}
