// jukebox watches my Spotify from a small server of mine and is a second behind at most.
const JUKEBOX = 'https://jukebox.ohrt.dev';

export type Track = {
  title: string;
  artist: string;
  url: string;
  playing: boolean;
  at: number | null;
};

function usable(now: { tracks?: Track[] }) {
  const tracks = now?.tracks ?? [];
  if (!tracks[0]?.title) throw new Error('no tracks');
  return tracks;
}

export async function fetchTracks(): Promise<Track[]> {
  const res = await fetch(JUKEBOX + '/now.json', { signal: AbortSignal.timeout(4000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return usable(await res.json());
}

/** Hands over the tracks as they are now, and again the moment they change. The page keeps one connection open for it. */
export function follow(onTracks: (tracks: Track[]) => void) {
  const stream = new EventSource(JUKEBOX + '/events');
  stream.onmessage = (e) => {
    try {
      onTracks(usable(JSON.parse(e.data)));
    } catch {
      // nothing to show yet, keep what is on the page
    }
  };
  return stream;
}

const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Chicago' });

export function heading(track: Pick<Track, 'playing' | 'at'>) {
  if (track.playing) return { live: true, label: 'Now Playing', state: '▶ live' };
  return { live: false, label: 'Recently Played', state: track.at === null ? '' : DAY.format(track.at) };
}
