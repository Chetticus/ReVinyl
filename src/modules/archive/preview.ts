export interface Preview {
  provider: 'Apple Music' | 'Deezer';
  embed: string;
  link: string;
}

// Only construct frames for single-track URLs on the two catalog hosts.
export function previewFor(link?: string): Preview | undefined {
  if (!link) return;
  const deezer = /^https:\/\/www\.deezer\.com\/track\/(\d+)$/.exec(link);
  if (deezer)
    return {
      provider: 'Deezer',
      link,
      embed: 'https://widget.deezer.com/widget/dark/track/' + deezer[1],
    };
  if (
    /^https:\/\/music\.apple\.com\/us\/album\/[\w%-]+\/\d+\?i=\d+$/.test(link)
  ) {
    return {
      provider: 'Apple Music',
      link,
      embed: link.replace('https://music.', 'https://embed.music.'),
    };
  }
}
