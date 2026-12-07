import { fetchTracksOnce } from '../lib/listens-build';

// The tracks this build shipped. The next build falls back on them if ListenBrainz turns it away.
export async function GET() {
  const now = Date.now();
  // a song that was playing is a finished play by the time anyone reads this
  const tracks = (await fetchTracksOnce()).map((t) => ({ ...t, playing: false, at: t.at ?? now }));
  return new Response(JSON.stringify(tracks), { headers: { 'Content-Type': 'application/json' } });
}
