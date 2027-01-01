// What the Jukebox page shows, as plain rules. Tests: node --test src/lib/jukebox-state.test.ts

type User = { _id: string; username: string };
type Rating = { userId: User; rating: number };
type Song = { _id: string; ratings: Rating[]; userHasRated: boolean };

/** Rounded average of all ratings, null while there are none. */
type Scored<S> = S & { score: number | null };

/**
 * The songs you can still rate as they came in, and the others with the best first. The server
 * also calls your own song rated, because you can't rate it.
 *
 * `sent`: ratings you have just sent, by song. They count before the songs have
 * been loaded again.
 */
export function songLists<S extends Song>(
  songs: S[],
  sent: Record<string, number>,
  me: User
): { toRate: S[]; rated: Scored<S>[] } {
  // The server sorts by rating, which would tell who is ahead.
  const toRate = songs
    .filter((song) => !song.userHasRated && !(song._id in sent))
    .sort((a, b) => (a._id < b._id ? -1 : 1));
  const rated = songs
    .filter((song) => !toRate.includes(song))
    .map((song) => (song.userHasRated ? song : withRating(song, { userId: me, rating: sent[song._id] })))
    .map((song) => ({ song, average: averageOf(song.ratings) }))
    .sort((a, b) => (b.average ?? 0) - (a.average ?? 0))
    .map(({ song, average }) => ({ ...song, score: average === null ? null : Math.round(average) }));

  return { toRate, rated };
}

function withRating<S extends Song>(song: S, rating: Rating): S {
  const ratings = [...song.ratings, rating].sort((a, b) => b.rating - a.rating);
  return { ...song, ratings, userHasRated: true };
}

function averageOf(ratings: Rating[]) {
  if (ratings.length === 0) return null;
  return ratings.reduce((sum, { rating }) => sum + rating, 0) / ratings.length;
}

/** Songs come from Apple. Only older ones have an id from Spotify. */
export function songLinks(song: {
  title: string;
  artist: string;
  spotifyTrackId?: string;
  appleMusicUrl?: string;
}) {
  const search = encodeURIComponent(`${song.title} ${song.artist}`);
  return {
    Spotify: song.spotifyTrackId
      ? `https://open.spotify.com/track/${song.spotifyTrackId}`
      : `https://open.spotify.com/search/${search}`,
    "Apple Music": song.appleMusicUrl ?? `https://music.apple.com/de/search?term=${search}`,
    YouTube: `https://www.youtube.com/results?search_query=${search}`,
  };
}

/**
 * As in the group's settings. The server creates them in that order, one after
 * the other, and sends the newest first.
 */
export function inOrder<J extends { createdAt: string }>(jukeboxes: J[]): J[] {
  return [...jukeboxes].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
}

/** The one Home speaks of: first add your songs, then rate the others. */
export function firstToOpen<
  J extends { userHasSubmitted: boolean; songs: { userHasRated: boolean }[] },
>(jukeboxes: J[]): J | undefined {
  return (
    jukeboxes.find(({ userHasSubmitted }) => !userHasSubmitted) ??
    jukeboxes.find(({ songs }) => songs.some((song) => !song.userHasRated)) ??
    jukeboxes[0]
  );
}

// The server opens new ones in the hour after four, and its days are UTC.
const OPENS_AT = 4;

/** When the next one opens. `days` of the month, where 0 is its last day. */
export function nextJukebox(days: number[], now: Date): Date | null {
  // Every day of the settings comes up within two months.
  for (let ahead = 0; ahead <= 62; ahead++) {
    const at = (day: number) =>
      new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), day, OPENS_AT));
    const opening = at(now.getUTCDate() + ahead);
    const isLastDay = at(now.getUTCDate() + ahead + 1).getUTCDate() === 1;
    const over = now.getTime() >= opening.getTime() + 60 * 60 * 1000;
    if (!over && (days.includes(opening.getUTCDate()) || (days.includes(0) && isLastDay))) {
      return opening;
    }
  }
  return null;
}

/** "today" or "on January 1", in the time of the phone. */
export function openingDay(opening: Date, now: Date): string {
  if (opening.toDateString() === now.toDateString()) return "today";
  return `on ${opening.toLocaleDateString("en-US", { month: "long", day: "numeric" })}`;
}
