import { fetchTracks, type Track } from './listens';
import seed from './listens-seed.json';

// ListenBrainz hears about plays from Spotify half an hour late. Good enough to build with when jukebox is down.
const LISTENBRAINZ = 'https://api.listenbrainz.org/1/user/oliverohrt';
const PROFILE = 'https://listenbrainz.org/user/oliverohrt/';
// What the last deploy shipped, for a build that neither of them answers.
const LAST_GOOD = 'https://ohrt.dev/tracks.json';

type RawListen = {
  listened_at?: number;
  track_metadata?: { track_name?: string; artist_name?: string; additional_info?: { origin_url?: string } };
};

async function listenBrainz(): Promise<Track[]> {
  const res = await fetch(LISTENBRAINZ + '/listens?count=3', { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const raw: RawListen[] = (await res.json())?.payload?.listens ?? [];
  const tracks = raw
    .filter((l) => l.track_metadata?.track_name && l.listened_at)
    .map((l) => ({
      title: l.track_metadata!.track_name!,
      artist: l.track_metadata!.artist_name ?? '',
      url: l.track_metadata!.additional_info?.origin_url ?? PROFILE,
      playing: false,
      at: l.listened_at! * 1000,
    }));
  if (tracks.length === 0) throw new Error('no tracks');
  return tracks;
}

async function lastGood(): Promise<Track[]> {
  const res = await fetch(LAST_GOOD, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const tracks: Track[] = await res.json();
  if (!Array.isArray(tracks) || !tracks[0]?.title) throw new Error('no tracks');
  return tracks;
}

let pending: Promise<Track[]> | undefined;
/** Jukebox, else ListenBrainz, else the tracks on the live site, else the ones kept in the repo: the box is never empty. */
export const fetchTracksOnce = () =>
  (pending ??= fetchTracks()
    .catch((err) => {
      console.warn(`[listens] jukebox: ${err}, trying listenbrainz`);
      return listenBrainz();
    })
    .catch((err) => {
      console.warn(`[listens] ${err}, trying the tracks the live site has`);
      return lastGood();
    })
    .catch((err): Track[] => {
      console.warn(`[listens] ${err}, using the tracks kept in the repo`);
      return seed;
    }));
