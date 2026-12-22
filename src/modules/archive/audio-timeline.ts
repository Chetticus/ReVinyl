import type { RecordingAudio } from './types';

/** Intro renditions carry a stable suffix because the API has no offset field. */
export function audioLeadIn(asset: RecordingAudio | undefined) {
  return asset?.type === 'VINYLIZED' &&
    asset.originalFilename.endsWith('-vinylized-intro.mp3')
    ? 4.5
    : 0;
}

// The shared clock starts with the music. Only a fresh start includes the lead-in.
export function songTime(seconds: number, asset?: RecordingAudio) {
  return Math.max(0, seconds - audioLeadIn(asset));
}
export function fileTime(seconds: number, asset?: RecordingAudio) {
  return seconds > 0 ? seconds + audioLeadIn(asset) : 0;
}
export function switchedPosition(
  seconds: number,
  from?: RecordingAudio,
  to?: RecordingAudio
) {
  return fileTime(songTime(seconds, from), to);
}
