import { previewFor } from '@/modules/archive/preview';
import catalog from '@/modules/archive/guide.json';
import plan from '../../../../docs/admin-import-plan.json';

type Entry = {
  startYear?: number;
  endYear?: number;
  slug: string;
  name?: string;
  translations?: { locale: string; title: string }[];
};
const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replaceAll('đ', 'd');
const entry = (
  name: string,
  slug = fold(name).replace(/[^a-z0-9]+/g, '-')
) => ({ name, title: name, id: slug, slug });
const lookup = Object.fromEntries(
  Object.entries(plan.lookups).map(([k, v]) => [
    k,
    (v as Entry[]).map(x => ({ ...x, id: x.slug })),
  ])
);
const find = (kind: string, slug?: string) =>
  lookup[kind]?.find(x => x.slug === slug);
for (const decade of [1950, 1960, 1970]) {
  lookup.eras.push({
    ...entry(decade + 's'),
    startYear: decade,
    endYear: decade + 9,
    translations: [
      { locale: 'vi', title: 'Thập niên ' + decade },
      { locale: 'en', title: 'The ' + decade + 's' },
    ],
  });
}
for (const era of lookup.eras) {
  if (era.slug === '2020s')
    era.translations = era.translations?.map(({ locale, title }) => ({
      locale,
      title,
    }));
}
lookup.eras.sort((a, b) => a.slug.localeCompare(b.slug));
for (const name of new Set(catalog.map(s => s.style).filter(Boolean)))
  if (name) lookup.genres.push(entry(name));
lookup.regions.push(entry('Âu Mỹ', 'west'));
const positive = (v: string | null, fallback: number) =>
  Number.isSafeInteger(Number(v)) && Number(v) > 0 ? Number(v) : fallback;

export function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const locale = q.get('locale') === 'en' ? 'en' : 'vi';
  const resource = q.get('resource');
  const vi = locale === 'vi';
  const regions = lookup.regions.map(r =>
    r.slug === 'west' && !vi ? entry('Western', 'west') : r
  );
  if (resource === 'guide')
    return Response.json(
      catalog.map(({ slug, t, a, collection, y, d, b, en, vi, link }) => ({
        slug,
        t,
        a,
        collection,
        y: y ?? plan.records.find(r => r.slug === slug)?.year,
        d,
        b,
        en,
        vi,
        preview: d
          ? undefined
          : previewFor(
              link ??
                plan.records.find(r => r.slug === slug)?.references[0]?.url
            ),
      }))
    );
  if (resource === 'lookups') return Response.json({ ...lookup, regions });
  const records = catalog.map(s => {
    const item = plan.records.find(r => r.slug === s.slug);
    const ids = item?.lookupSlugs;
    const year = item?.year ?? s.y;
    const era = find(
      'eras',
      year ? Math.floor(year / 10) * 10 + 's' : undefined
    );
    const album =
      find('albums', ids?.album) ??
      (s.edition ? entry(s.edition, 'album-' + s.id) : undefined);
    const translations = (['vi', 'en'] as const).map(lang => {
      const vn = lang === 'vi';
      const original: { title: string; lyricsMeaning?: string } | undefined =
        item?.translations.find(t => t.locale === lang);
      const edition = s.editionTitle
        ? (vn ? 'Ấn bản trên Deezer' : 'Deezer edition') +
          ' · ' +
          s.editionTitle +
          ' · ' +
          s.edition +
          ' (' +
          s.editionDate +
          ')'
        : undefined;
      return {
        locale: lang,
        title: s.t,
        shortSummary: vn ? s.summaryVi : s.summaryEn,
        historicalContext:
          (vn ? s.historyVi : s.historyEn) ??
          edition ??
          (album && year ? [s.a, album.name, year].join(' · ') : undefined),
        lyricsMeaning:
          original?.lyricsMeaning ?? (vn ? s.meaningVi : s.meaningEn),
        culturalContext: vn ? s.cultureVi : s.cultureEn,
        whatToListenFor: s[lang],
      };
    });
    const references = [
      ...(s.essayUrl && s.essayTitle
        ? [{ title: s.essayTitle, url: s.essayUrl }]
        : []),
      ...(item?.references ?? [])
        .filter(r => !r.url.includes('1555738912'))
        .map(r => ({ title: r.title, url: r.url, publisher: r.publisher })),
      ...(s.url && s.source ? [{ title: s.source, url: s.url }] : []),
      ...(s.link
        ? [
            {
              title: s.editionTitle + ' · ' + s.edition,
              url: s.link,
              publisher: 'Deezer',
            },
          ]
        : []),
    ].map((r, i) => ({ reference: { ...r, id: s.slug + i } }));
    return {
      preview: s.d ? undefined : previewFor(s.link ?? item?.references[0]?.url),
      id: s.slug,
      slug: s.slug,
      status: 'PUBLISHED',
      year,
      coverImage: s.art || item?.coverImage,
      artist: find('artists', ids?.artist) ?? (s.a ? entry(s.a) : undefined),
      album,
      genre:
        find('genres', ids?.genre) ?? (s.style ? entry(s.style) : undefined),
      region: regions.find(
        r =>
          r.slug ===
          (s.collection === 'west' ? 'west' : (ids?.region ?? 'viet-nam'))
      ),
      era: era && {
        ...era,
        translation: era.translations?.find(t => t.locale === locale),
      },
      translations,
      translation: translations.find(t => t.locale === locale),
      requestedTranslationAvailable: true,
      audio:
        s.d && s.b
          ? [s.d, s.b].map((url, i) => ({
              url,
              id: s.slug + i,
              type: i ? 'VINYLIZED' : 'DIGITAL',
              originalFilename: s.slug + (i ? '-vinylized-intro' : '') + '.mp3',
            }))
          : [],
      instruments: [],
      references,
    };
  });
  if (resource === 'timeline')
    return Response.json(
      lookup.eras.flatMap(e => {
        const recordings = records.filter(r => r.era?.slug === e.slug);
        const unique = (k: 'artist' | 'album') =>
          Array.from(
            new Map(
              recordings.flatMap(r => (r[k] ? [[r[k].id, r[k]] as const] : []))
            ).values()
          );
        return recordings.length
          ? [
              {
                ...e,
                translation: e.translations?.find(t => t.locale === locale),
                recordings: recordings.map(({ slug, id, translations }) => ({
                  slug,
                  id,
                  translations: translations.map(({ locale, title }) => ({
                    locale,
                    title,
                  })),
                })),
                artists: unique('artist'),
                albums: unique('album'),
              },
            ]
          : [];
      })
    );
  if (resource === 'detail') {
    const r = records.find(x => x.slug === q.get('slug'));
    return r
      ? Response.json({
          ...r,
          related: records
            .filter(
              x => x.slug !== r.slug && r.artist && x.artist?.id === r.artist.id
            )
            .slice(0, 4),
        })
      : Response.json({}, { status: 404 });
  }
  if (resource !== 'list') return Response.json({}, { status: 400 });
  const matching = records.filter(
    r =>
      (q.get('playable') !== '1' || r.audio.length > 0) &&
      ['era', 'genre', 'region'].every(
        k => !q.get(k) || r[k as 'era' | 'genre' | 'region']?.slug === q.get(k)
      ) &&
      (!q.get('instrument') ||
        plan.records
          .find(x => x.slug === r.slug)
          ?.instruments.some(i => i.instrumentSlug === q.get('instrument'))) &&
      fold(
        [r.translation?.title, r.artist?.name, r.album?.name].join(' ')
      ).includes(fold(q.get('search') ?? ''))
  );
  const perPage = Math.min(100, positive(q.get('perPage'), 12)),
    page = positive(q.get('page'), 1);
  return Response.json({
    page,
    perPage,
    total: matching.length,
    totalPages: Math.ceil(matching.length / perPage),
    data: matching.slice((page - 1) * perPage, page * perPage),
  });
}
