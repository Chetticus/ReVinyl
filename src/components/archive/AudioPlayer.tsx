'use client';
import { claimPlayback, onPlaybackChange } from '@/modules/archive/playback';
import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2 } from 'lucide-react';
import { copy } from '@/i18n/archive';
import type {
  AudioType,
  Locale,
  RecordingAudio,
} from '@/modules/archive/types';
import { createVinylRoom } from '@/modules/archive/vinyl-room';
import { songTime, fileTime } from '@/modules/archive/audio-timeline';

const time = (seconds: number) => {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  return `${Math.floor(safe / 60)}:${Math.floor(safe % 60)
    .toString()
    .padStart(2, '0')}`;
};

export function AudioPlayer(props: {
  compact?: boolean;
  assets: RecordingAudio[];
  locale: Locale;
}) {
  return (
    <AudioTransport
      key={props.assets.map(a => `${a.type}:${a.url}`).join('|')}
      {...props}
    />
  );
}

function AudioTransport({
  compact = false,
  assets,
  locale,
}: {
  compact?: boolean;
  assets: RecordingAudio[];
  locale: Locale;
}) {
  const players = useRef<Partial<Record<AudioType, HTMLAudioElement>>>({});
  const initialType = assets.some(a => a.type === 'DIGITAL')
    ? 'DIGITAL'
    : 'VINYLIZED';
  const activeType = useRef<AudioType>(initialType);
  const [type, setType] = useState<AudioType>(initialType);
  const room = useRef<ReturnType<typeof createVinylRoom> | null>(null);
  const intendedPlayback = useRef(false);
  // All React state and controls use song seconds, never MP3 positions.
  const position = useRef(0);
  const assetFor = (kind: AudioType) => assets.find(a => a.type === kind);
  const other = (kind: AudioType) =>
    kind === 'DIGITAL' ? 'VINYLIZED' : 'DIGITAL';
  const pauseBoth = () =>
    Object.values(players.current).forEach(player => player.pause());
  const syncStandby = (kind: AudioType) => {
    const source = players.current[kind];
    const target = other(kind);
    const standby = players.current[target];
    if (
      !source ||
      !standby ||
      !intendedPlayback.current ||
      source.paused ||
      source.seeking ||
      source.readyState < 3
    )
      return;
    standby.muted = true;
    const seconds = songTime(source.currentTime, assetFor(kind));
    // Do not run the digital track ahead of the opening surface noise.
    if (seconds === 0 || standby.seeking || standby.error) return;
    const desired = fileTime(seconds, assetFor(target));
    if (
      standby.readyState >= 1 &&
      Math.abs(standby.currentTime - desired) > 0.08
    )
      standby.currentTime = desired;
    // If a browser blocks background playback, choose() can still seek on demand.
    if (standby.paused && !standby.ended) void standby.play().catch(() => {});
  };
  const playRequest = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [failed, setFailed] = useState(false);
  const t = copy[locale];

  useEffect(() => {
    const elements = players.current;
    // Server-rendered audio can finish loading metadata before hydration.
    const digital = elements.DIGITAL;
    const vinyl = elements.VINYLIZED;
    if (digital && Number.isFinite(digital.duration)) {
      setDuration(digital.duration);
    } else if (vinyl && Number.isFinite(vinyl.duration)) {
      setDuration(
        songTime(
          vinyl.duration,
          assets.find(a => a.type === 'VINYLIZED')
        )
      );
    }
  }, [assets]);

  useEffect(() => {
    const elements = players.current;
    const requests = playRequest;
    return () => {
      intendedPlayback.current = false;
      requests.current++;
      Object.values(elements).forEach(player => player.pause());
      room.current?.dispose();
    };
  }, []);

  const owner = useRef(Symbol());
  useEffect(
    () =>
      onPlaybackChange(owner.current, () => {
        intendedPlayback.current = false;
        playRequest.current++;
        room.current?.setAudible(false);
        Object.values(players.current).forEach(player => player.pause());
        setPlaying(false);
      }),
    []
  );
  const play = async (value: AudioType) => {
    const player = players.current[value];
    if (!player) return;
    claimPlayback(owner.current);
    player.muted = false;
    const request = ++playRequest.current;
    setFailed(false);
    try {
      if (value === 'VINYLIZED') {
        room.current ??= createVinylRoom(player);
        room.current.setAudible(true);
        await room.current.resume();
      }
      if (
        !intendedPlayback.current ||
        activeType.current !== value ||
        request !== playRequest.current
      )
        return;
      await player.play();
      if (activeType.current === value && !player.paused) setPlaying(true);
      if (!intendedPlayback.current) player.pause();
      else if (activeType.current === value) syncStandby(value);
    } catch {
      if (activeType.current === value && request === playRequest.current) {
        intendedPlayback.current = false;
        setPlaying(false);
        pauseBoth();
        setFailed(true);
      }
    }
  };

  const choose = (value: AudioType) => {
    if (value === activeType.current) return;
    const previous = players.current[activeType.current];
    if (previous && previous.readyState >= 1) {
      position.current = songTime(
        previous.currentTime,
        assetFor(activeType.current)
      );
    }
    setCurrent(position.current);
    activeType.current = value;
    playRequest.current++;
    if (previous) previous.muted = true;
    room.current?.setAudible(false);
    setType(value);
    setFailed(false);
    const next = players.current[value];
    if (next && next.readyState >= 1) {
      const desired = fileTime(position.current, assetFor(value));
      if (
        next.paused ||
        !intendedPlayback.current ||
        Math.abs(next.currentTime - desired) > 0.08
      )
        next.currentTime = Math.min(desired, next.duration);
    }
    if (intendedPlayback.current) void play(value);
  };

  if (!assets.some(a => a.url))
    return (
      <p className='rounded-xl bg-white/10 p-4 text-sm text-white/70'>
        {t.audioUnavailable}
      </p>
    );

  return (
    <div
      data-playing={playing}
      className={
        compact
          ? 'contents'
          : 'space-y-4 rounded-2xl bg-[#241711] p-4 text-white md:p-6'
      }
    >
      <div
        className={
          compact
            ? 'flex rounded-full border border-[#b99060]/50 p-0.5 text-xs'
            : 'grid gap-2 sm:grid-cols-2'
        }
      >
        {(['DIGITAL', 'VINYLIZED'] as const).map(value => (
          <button
            key={value}
            type='button'
            disabled={!assets.some(a => a.type === value && a.url)}
            aria-pressed={type === value}
            onClick={() => choose(value)}
            className={
              compact
                ? 'rounded-full px-2.5 py-2 text-[#efdbbc] aria-pressed:bg-[#edbc72] aria-pressed:text-[#271809]'
                : `rounded-xl border p-3 text-left ${type === value ? 'border-[#E4722C] bg-[#E4722C]/20' : 'border-white/20'} disabled:opacity-35`
            }
          >
            <b>{value === 'DIGITAL' ? t.digital : t.vinylized}</b>
            {!compact && (
              <span className='mt-1 block text-xs text-white/70'>
                {value === 'DIGITAL' ? t.digitalHelp : t.vinylizedHelp}
              </span>
            )}
          </button>
        ))}
      </div>
      {assets
        .filter(a => a.url)
        .map(asset => (
          <audio
            key={asset.type}
            ref={element => {
              if (element) players.current[asset.type] = element;
            }}
            src={asset.url}
            crossOrigin={asset.type === 'VINYLIZED' ? 'anonymous' : undefined}
            preload='metadata'
            onLoadedMetadata={event => {
              const player = event.currentTarget;
              player.volume = volume;
              const digital = players.current.DIGITAL;
              if (
                Number.isFinite(player.duration) &&
                (asset.type === 'DIGITAL' ||
                  !Number.isFinite(digital?.duration))
              ) {
                setDuration(songTime(player.duration, asset));
              }
              if (activeType.current !== asset.type) return;
              player.currentTime = Math.min(
                fileTime(position.current, asset),
                player.duration
              );
            }}
            onWaiting={() => {
              if (activeType.current === asset.type)
                players.current[other(asset.type)]?.pause();
            }}
            onPlaying={() => {
              if (activeType.current === asset.type) syncStandby(asset.type);
            }}
            onTimeUpdate={event => {
              if (activeType.current !== asset.type) return;
              position.current = songTime(
                event.currentTarget.currentTime,
                asset
              );
              setCurrent(position.current);
              syncStandby(asset.type);
            }}
            onPlay={() => {
              if (activeType.current === asset.type) setPlaying(true);
            }}
            onPause={() => {
              if (activeType.current === asset.type) setPlaying(false);
            }}
            onEnded={() => {
              if (activeType.current !== asset.type) return;
              intendedPlayback.current = false;
              pauseBoth();
              setPlaying(false);
              room.current?.setAudible(false);
            }}
            onError={() => {
              if (activeType.current === asset.type) {
                intendedPlayback.current = false;
                setPlaying(false);
                pauseBoth();
                setFailed(true);
              }
            }}
          />
        ))}
      <div
        className={
          compact
            ? 'col-span-full flex w-full items-center gap-2 text-[#ffebcd]'
            : 'flex items-center gap-3'
        }
      >
        <button
          type='button'
          aria-label={playing ? t.pause : t.play}
          onClick={() => {
            const player = players.current[type];
            if (!player) return;
            if (intendedPlayback.current) {
              intendedPlayback.current = false;
              playRequest.current++;
              pauseBoth();
              room.current?.setAudible(false);
              setPlaying(false);
            } else {
              intendedPlayback.current = true;
              void play(type);
            }
          }}
          className='grid size-11 shrink-0 place-items-center rounded-full bg-[#E4722C]'
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <span className='w-11 text-xs'>{time(current)}</span>
        <input
          aria-label={t.seek}
          className='min-w-0 flex-1 accent-[#E4722C]'
          type='range'
          min='0'
          max={duration || 0}
          value={Math.min(current, duration || 0)}
          step='.1'
          onChange={event => {
            position.current = Number(event.target.value);
            setCurrent(position.current);
            for (const asset of assets) {
              const player = players.current[asset.type];
              if (player && player.readyState >= 1) {
                if (asset.type !== type) player.pause();
                player.currentTime = fileTime(position.current, asset);
              }
            }
          }}
        />
        <span className='w-11 text-xs'>{time(duration)}</span>
        <Volume2 className='hidden sm:block' />
        <input
          aria-label={t.volume}
          className='hidden w-20 accent-[#E4722C] sm:block'
          type='range'
          min='0'
          max='1'
          step='.05'
          value={volume}
          onChange={event => {
            const next = Number(event.target.value);
            setVolume(next);
            Object.values(players.current).forEach(player => {
              player.volume = next;
            });
          }}
        />
      </div>
      {failed && (
        <p role='alert' className='col-span-full text-sm text-white/70'>
          {t.audioPlaybackError}
        </p>
      )}
    </div>
  );
}
