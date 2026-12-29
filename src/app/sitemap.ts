import type { MetadataRoute } from 'next';

import { LANGS, to } from '@/lib/lang';
import { SITE_URL } from '@/lib/site';
import { getAreas, getLawyers } from '@/server/firm';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [areas, lawyers] = await Promise.all([getAreas('en'), getLawyers('en')]);
  const paths = [
    '/',
    '/prices',
    '/people',
    ...areas.map(({ slug }) => `/areas/${slug}`),
    ...lawyers.map(({ slug }) => `/people/${slug}`),
  ];
  return paths.flatMap((path) =>
    LANGS.map((lang) => ({
      url: SITE_URL + to(lang, path),
      alternates: { languages: Object.fromEntries(LANGS.map((each) => [each, SITE_URL + to(each, path)])) },
    })),
  );
}
