import Link from 'next/link';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { getDictionary } from '@/i18n/dictionaries';
import { AudioPlayer } from '@/components/archive/AudioPlayer';
import type { Locale } from '@/modules/archive/types';
import songs from '@/modules/archive/guide.json';
import styles from './ListeningRoom.module.css';

const song = songs.find(s => s.slug === 'diem-xua-khanh-ly-1990')!;

function Turntable() {
  return (
    <div aria-hidden className={styles.deck}>
      <div className={styles.disc}>
        <div className={styles.label}>
          <svg viewBox='0 0 160 160'>
            <defs>
              <path id='vh-rim' d='M 21,80 A 59,59 0 1,1 139,80' />
            </defs>
            <circle cx='80' cy='80' r='72' fill='none' stroke='currentColor' />
            <circle
              cx='80'
              cy='80'
              r='69'
              fill='none'
              stroke='currentColor'
              strokeWidth='.5'
            />
            <text fontSize='9' letterSpacing='2.1' fontWeight='600'>
              <textPath href='#vh-rim' startOffset='50%' textAnchor='middle'>
                VINYL HERITAGE
              </textPath>
            </text>
            <g textAnchor='middle' fill='currentColor'>
              <text
                x='80'
                y='61'
                fontSize='22'
                fontWeight='600'
                fontFamily='Georgia, serif'
              >
                {song.t}
              </text>
              <text x='80' y='108' fontSize='12' letterSpacing='1'>
                {song.a.toLocaleUpperCase('vi')}
              </text>
              <text x='80' y='126' fontSize='8' letterSpacing='2'>
                VIỆT NAM
              </text>
              <text x='32' y='83' fontSize='9'>
                A
              </text>
              <text x='125' y='83' fontSize='9'>
                33 ⅓
              </text>
            </g>
          </svg>
        </div>
        <i />
      </div>
      <svg viewBox='0 0 500 400' className={styles.arm}>
        <defs>
          <linearGradient id='steel'>
            <stop stopColor='#4c4135' />
            <stop offset='.25' stopColor='#fff2ce' />
            <stop offset='.53' stopColor='#a59a84' />
            <stop offset='.75' stopColor='#e0d4bb' />
            <stop offset='1' stopColor='#453d32' />
          </linearGradient>
          <radialGradient id='pivot' cx='.32' cy='.24' r='.85'>
            <stop stopColor='#f3d9aa' />
            <stop offset='.45' stopColor='#97866c' />
            <stop offset='1' stopColor='#34271b' />
          </radialGradient>
        </defs>
        <circle
          cx='447'
          cy='67'
          r='42'
          fill='#17130f'
          stroke='#806844'
          strokeWidth='2'
        />
        <circle cx='447' cy='67' r='33' fill='url(#pivot)' />
        <g className={styles.needle}>
          <path
            d='M447 21 V222 Q447 240 438 255 L408 306'
            stroke='#262019'
            strokeWidth='14'
            fill='none'
          />
          <path
            d='M447 21 V222 Q447 240 438 255 L408 306'
            stroke='url(#steel)'
            strokeWidth='10'
            fill='none'
          />
          <rect
            x='430'
            y='6'
            width='34'
            height='33'
            rx='4'
            fill='url(#steel)'
            stroke='#34291e'
          />
          <circle
            cx='447'
            cy='67'
            r='18'
            fill='#29241e'
            stroke='#b4a58c'
            strokeWidth='3'
          />
          <circle cx='447' cy='67' r='9' fill='url(#pivot)' />
          <g transform='translate(411 300) rotate(31)'>
            <rect
              x='-12'
              width='24'
              height='51'
              rx='3'
              fill='#191815'
              stroke='#968165'
            />
            <path
              d='M-7 10 H7 M-7 15 H7 M-7 20 H7 M10 30 H32'
              stroke='#d2b999'
              strokeWidth='2'
            />
            <rect x='-9' y='44' width='18' height='10' rx='2' fill='#da6937' />
          </g>
        </g>
      </svg>
    </div>
  );
}

export default function HeroAboutExperience({
  locale = 'vi',
}: {
  locale?: Locale;
}) {
  const d = getDictionary(locale).home;
  const vi = locale === 'vi';
  return (
    <section className={styles.room}>
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.kicker}>{d.heroEyebrow}</p>
          <h1>
            {d.heroTitle}
            <br />
            <em>{d.heroAccent}</em>
          </h1>
          <p className={styles.blurb}>{d.heroDescription}</p>
          <div className={styles.links}>
            <Link href={'/' + locale + '/archive'}>
              {vi ? 'Khám phá kho nhạc' : 'Browse the archive'}{' '}
              <ArrowRight size={17} />
            </Link>
            <Link href={'/' + locale + '/exhibitions'}>
              {vi ? '6 triển lãm' : '6 exhibitions'} <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
        <div className={styles.station}>
          <Turntable />
          <div className={styles.console}>
            <Link
              href={'/' + locale + '/recordings/' + song.slug}
              className={styles.track}
            >
              {song.t} <span>· {song.a}</span> <ArrowUpRight size={16} />
            </Link>
            <AudioPlayer
              compact
              locale={locale}
              assets={[
                {
                  id: song.slug,
                  type: 'DIGITAL',
                  url: song.d!,
                  originalFilename: song.slug + '.mp3',
                },
                {
                  id: song.slug + '-vinyl',
                  type: 'VINYLIZED',
                  url: song.b!,
                  originalFilename: song.slug + '-vinylized-intro.mp3',
                },
              ]}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
