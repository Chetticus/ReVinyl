import { PreviewPlayer } from '@/components/archive/PreviewPlayer';
import { previewFor } from '@/modules/archive/preview';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import shows from '@/modules/archive/exhibitions.json';
import songs from '@/modules/archive/guide.json';
import plan from '../../../../docs/admin-import-plan.json';
import { AudioPlayer } from '@/components/archive/AudioPlayer';

export default async function Exhibitions({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ show?: string }>;
}) {
  const locale = (await params).locale === 'vi' ? 'vi' : 'en';
  const vi = locale === 'vi';
  const { show } = await searchParams;
  const current = shows.find(x => x.slug === show);
  if (show && !current) notFound();
  const base = '/' + locale + '/exhibitions';
  const tracks = (current?.tracks ?? shows.map(x => x.tracks[0])).map(
    slug => songs.find(s => s.slug === slug)!
  );
  return (
    <main className='vinyl-striped-bg min-h-screen pt-32 pb-20 text-[#efe3cd]'>
      <div className='mx-auto max-w-6xl px-6'>
        <Link
          className='text-[#e9a074] hover:underline'
          href={current ? base : '/' + locale + '/archive'}
        >
          ←{' '}
          {current
            ? vi
              ? 'Tất cả triển lãm'
              : 'All exhibitions'
            : vi
              ? 'Kho âm nhạc'
              : 'Music archive'}
        </Link>
        <h1 className='mt-8 max-w-4xl text-5xl font-semibold tracking-tight md:text-7xl'>
          {current?.[locale].title ??
            (vi ? 'Triển lãm âm nhạc' : 'Curated exhibitions')}
        </h1>
        <p className='mt-6 max-w-3xl text-xl leading-relaxed text-[#d9c4a5]'>
          {current?.[locale].intro ??
            (vi
              ? 'Mỗi triển lãm kể một câu chuyện qua sáu bản thu. Chọn một chủ đề để bắt đầu.'
              : 'Each exhibition tells a story in six recordings. Choose a theme to begin.')}
        </p>
        <div
          className={
            current
              ? 'mt-12 divide-y divide-[#63462f]'
              : 'mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3'
          }
        >
          {tracks.map((song, i) => {
            const preview = previewFor(
              song.link ??
                plan.records.find(r => r.slug === song.slug)?.references[0]?.url
            );
            const art =
              song.art ||
              plan.records.find(r => r.slug === song.slug)?.coverImage;
            const href = current
              ? '/' + locale + '/recordings/' + song.slug
              : base + '?show=' + shows[i].slug;
            return (
              <article
                key={song.slug}
                className={
                  current
                    ? 'grid gap-6 py-9 md:grid-cols-[220px_1fr]'
                    : 'rounded-3xl border border-[#543922] bg-[#2b1e15] p-5'
                }
              >
                <Link
                  href={href}
                  aria-label={current ? song.t : shows[i][locale].title}
                  className='relative block aspect-square overflow-hidden rounded-2xl'
                >
                  {art && (
                    <Image
                      src={art}
                      alt=''
                      fill
                      sizes='(max-width:768px) 90vw, 340px'
                      className='object-cover transition-transform hover:scale-105'
                    />
                  )}
                </Link>
                <div className='min-w-0'>
                  <div className='mt-5 text-sm uppercase tracking-widest text-[#efaa73]'>
                    0{i + 1} / 06 {current && song.a ? ' · ' + song.a : ''}
                  </div>
                  <h2 className='mt-2 text-3xl font-semibold'>
                    <Link className='hover:underline' href={href}>
                      {current ? song.t : shows[i][locale].title} ↗
                    </Link>
                  </h2>
                  <p className='my-4 text-lg text-[#d9c4a5]'>
                    {current
                      ? song[locale]
                      : shows[i][locale].intro.split('. ')[0] + '.'}
                  </p>
                  {current && song.historyEn && (
                    <div className='mb-5 max-w-2xl leading-7'>
                      <p>{vi ? song.historyVi : song.historyEn}</p>
                      <a
                        className='mt-2 inline-block text-sm text-[#efaa73] underline underline-offset-4'
                        href={song.essayUrl ?? song.url}
                        target='_blank'
                        rel='noreferrer'
                      >
                        {song.essayTitle ?? song.source} ↗
                      </a>
                    </div>
                  )}
                  {current &&
                    (song.d && song.b ? (
                      <AudioPlayer
                        locale={locale}
                        assets={[song.d, song.b].map((url, index) => ({
                          id: song.slug + index,
                          type: index ? 'VINYLIZED' : 'DIGITAL',
                          url,
                          originalFilename: song.slug + '.mp3',
                        }))}
                      />
                    ) : preview ? (
                      <PreviewPlayer
                        preview={preview}
                        title={song.t}
                        locale={locale}
                      />
                    ) : (
                      <Link className='underline' href={href}>
                        {vi
                          ? 'Xem tư liệu và nguồn nghe'
                          : 'View notes and listening sources'}
                      </Link>
                    ))}
                </div>
              </article>
            );
          })}
        </div>
        {current && (
          <aside className='mt-8 rounded-3xl bg-[#ede2d0] p-8 text-3xl text-[#302a26]'>
            {current[locale].question}
            <Link className='mt-6 block text-lg underline' href={base}>
              {vi ? 'Chọn triển lãm khác' : 'Explore another exhibition'} →
            </Link>
          </aside>
        )}
      </div>
    </main>
  );
}
