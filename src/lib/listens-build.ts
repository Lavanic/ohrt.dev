import { fetchTracks, type Track } from './listens';
import seed from './listens-seed.json';

// What the last deploy shipped, for a build that ListenBrainz turns away.
const LAST_GOOD = 'https://ohrt.dev/tracks.json';

async function lastGood(): Promise<Track[]> {
  const res = await fetch(LAST_GOOD, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const tracks: Track[] = await res.json();
  if (!Array.isArray(tracks) || !tracks[0]?.title) throw new Error('no tracks');
  return tracks;
}

let pending: Promise<Track[]> | undefined;
/** Fresh tracks, else the ones on the live site, else the ones kept in the repo: the box is never empty. */
export const fetchTracksOnce = () =>
  (pending ??= fetchTracks()
    .catch((err) => {
      console.warn(`[listens] ${err}, trying the tracks the live site has`);
      return lastGood();
    })
    .catch((err): Track[] => {
      console.warn(`[listens] ${err}, using the tracks kept in the repo`);
      return seed;
    }));
