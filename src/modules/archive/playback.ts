// A cross-origin player cannot be paused directly. Close its frame when
// another recording starts, and cancel pending local playback requests.
const listeners = new Map<symbol, () => void>();
export function onPlaybackChange(owner: symbol, stop: () => void) {
  listeners.set(owner, stop);
  return () => {
    listeners.delete(owner);
  };
}
export function claimPlayback(owner: symbol) {
  listeners.forEach((stop, key) => {
    if (key !== owner) stop();
  });
}
