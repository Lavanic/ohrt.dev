// ListenBrainz records every play from Spotify and answers without a key.
const API = 'https://api.listenbrainz.org/1/user/oliverohrt';
const PROFILE = 'https://listenbrainz.org/user/oliverohrt/';

export type Track = {
  title: string;
  artist: string;
  url: string;
  playing: boolean;
  at: number | null;
};

type RawListen = {
  listened_at?: number;
  track_metadata?: { track_name?: string; artist_name?: string; additional_info?: { origin_url?: string } };
};

async function listens(path: string): Promise<RawListen[]> {
  const res = await fetch(API + path, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json())?.payload?.listens ?? [];
}

export async function fetchTracks(): Promise<Track[]> {
  // the song playing now is a bonus: without it the finished plays still fill the box
  const [now, past] = await Promise.all([listens('/playing-now').catch(() => []), listens('/listens?count=3')]);
  const raw = [...now.slice(0, 1), ...past].filter((l) => l.track_metadata?.track_name);
  if (raw.length === 0) throw new Error('no tracks');
  return raw.slice(0, 3).map((l, i) => ({
    title: l.track_metadata!.track_name!,
    artist: l.track_metadata!.artist_name ?? '',
    url: l.track_metadata!.additional_info?.origin_url ?? PROFILE,
    playing: i === 0 && now.length > 0,
    at: l.listened_at ? l.listened_at * 1000 : null,
  }));
}

const LIVE_FOR = 15 * 60 * 1000;
const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Chicago' });

export function heading(track: Pick<Track, 'playing' | 'at'>, now = Date.now()) {
  const live = track.playing || (track.at !== null && now - track.at <= LIVE_FOR);
  if (live) return { live, label: 'Now Playing', state: '▶ live' };
  return { live, label: 'Recently Played', state: track.at === null ? '' : DAY.format(track.at) };
}
