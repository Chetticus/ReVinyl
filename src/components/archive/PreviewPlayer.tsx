'use client';
import { useEffect, useRef, useState } from 'react';
import type { Preview } from '@/modules/archive/preview';
import type { Locale } from '@/modules/archive/types';
import { claimPlayback, onPlaybackChange } from '@/modules/archive/playback';

export function PreviewPlayer({
  preview,
  title,
  locale,
}: {
  preview: Preview;
  title: string;
  locale: Locale;
}) {
  const [open, setOpen] = useState(false);
  const owner = useRef(Symbol());
  const vi = locale === 'vi';
  useEffect(() => onPlaybackChange(owner.current, () => setOpen(false)), []);
  return (
    <div className='space-y-3 text-sm leading-6'>
      <div className='flex flex-wrap items-center gap-4'>
        <button
          type='button'
          aria-expanded={open}
          onClick={() => {
            if (!open) claimPlayback(owner.current);
            setOpen(!open);
          }}
          className='rounded-full bg-[#ed8848] px-5 py-2 font-semibold text-[#27170f] hover:bg-[#ffac79]'
        >
          {open
            ? vi
              ? 'Đóng trình phát'
              : 'Close player'
            : (vi ? 'Nghe thử qua ' : 'Preview with ') + preview.provider}
        </button>
        <a
          className='text-[#ffe1b4] underline underline-offset-4'
          href={preview.link}
          target='_blank'
          rel='noreferrer'
        >
          {vi ? 'Mở trên' : 'Open on'} {preview.provider} ↗
        </a>
      </div>
      {open && (
        <iframe
          className='w-full rounded-xl border-0'
          height={preview.provider === 'Deezer' ? 230 : 180}
          src={preview.embed}
          title={title + ' · ' + preview.provider}
          allow='encrypted-media'
          referrerPolicy='strict-origin-when-cross-origin'
        />
      )}
      <p className='text-[#d9c4a5]'>
        {vi
          ? 'Thời lượng nghe thử tùy khu vực và tài khoản.'
          : 'Preview availability and duration vary by region and account.'}
      </p>
    </div>
  );
}
