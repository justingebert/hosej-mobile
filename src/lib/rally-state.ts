// What the Rally page shows, as plain rules. Tests: node --test src/lib/rally-state.test.ts

import type { Bar, Member } from "./question-state";

type Submission = { _id: string; userId: string; votes: { user: string }[] };
type Rally = {
  status: string;
  submissions: Submission[];
  submissionEnd: string | null;
};

/** The server sends no flags for this, so it comes from the photos themselves. */
export function deriveUserState({ submissions }: Pick<Rally, "submissions">, userId: string) {
  return {
    hasSubmitted: submissions.some((submission) => submission.userId === userId),
    hasVoted: submissions.some(({ votes }) => votes.some(({ user }) => user === userId)),
  };
}

/** Voting is over. */
export const isFinished = ({ status }: Pick<Rally, "status">) =>
  status === "completed" || status === "results";

export type Stage = "collecting" | "sent" | "voting" | "results";

export function stageOf(rally: Pick<Rally, "status" | "submissions">, userId: string): Stage {
  const { hasSubmitted, hasVoted } = deriveUserState(rally, userId);
  if (rally.status === "submission") return hasSubmitted ? "sent" : "collecting";
  if (isFinished(rally) || hasVoted || rally.submissions.length === 0) return "results";
  // You can't vote for your own, and it may be the only one.
  return rally.submissions.some((submission) => submission.userId !== userId) ? "voting" : "sent";
}

/** The same order as on Home: the one that needs you is open first. */
export function firstRally<T extends Rally>(rallies: T[], userId: string): T | undefined {
  const rank = (rally: T) => {
    const stage = stageOf(rally, userId);
    if (stage === "voting") return 0;
    if (stage === "collecting") return 1;
    if (stage === "sent") return 4;
    return isFinished(rally) ? 2 : 3;
  };
  return [...rallies].sort((a, b) => rank(a) - rank(b))[0];
}

// Collecting photos

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Rough on purpose. The server moves Rallies once a night, sometime within an hour,
 * and takes photos until then. A countdown would reach zero while everything is
 * still open.
 */
function nightsLeft(submissionEnd: string, now: number): number {
  return Math.max(1, Math.ceil((new Date(submissionEnd).getTime() - now) / DAY_MS));
}

export function deriveSubmissionWindow(
  { submissionEnd }: Pick<Rally, "submissionEnd">,
  now = Date.now()
): string | null {
  if (!submissionEnd) return null;
  const nights = nightsLeft(submissionEnd, now);
  return nights === 1 ? "Last day" : `${nights} days left`;
}

export function votingStarts(
  { submissionEnd }: Pick<Rally, "submissionEnd">,
  now = Date.now()
): string | null {
  if (!submissionEnd) return null;
  const nights = nightsLeft(submissionEnd, now);
  return `Voting starts ${nights === 1 ? "tomorrow" : `in ${nights} days`}.`;
}

/** "tomorrow" or "in 4 days", by the days on this phone's calendar. */
export function nextRallyDay(startsAt: string, now = Date.now()): string {
  const midnight = (time: number) => new Date(time).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(new Date(startsAt).getTime()) - midnight(now)) / DAY_MS);
  if (days <= 0) return "today";
  return days === 1 ? "tomorrow" : `in ${days} days`;
}

/** On Home, once the finished Rally is old news. `next` as the server sends it. */
export function nextRallyLine(next: { startsAt: string | null } | null, now = Date.now()): string {
  if (!next) return "Write a task";
  return next.startsAt ? `Next one ${nextRallyDay(next.startsAt, now)}` : "Start the next one";
}

/** The first day a new Rally can be set to start on. */
export function tomorrow(now = Date.now()): Date {
  const day = new Date(now);
  day.setDate(day.getDate() + 1);
  return day;
}

/** "2026-12-24", the day on this phone's calendar. `toISOString` would shift it. */
export function dayString(date: Date): string {
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** How much of the time is left, 0 to 1. Never quite nothing: it can be over and still open. */
export function timeLeftShare(
  { startTime, submissionEnd }: { startTime: string | null; submissionEnd: string | null },
  now = Date.now()
): number | null {
  if (!startTime || !submissionEnd) return null;
  const [start, end] = [startTime, submissionEnd].map((time) => new Date(time).getTime());
  return Math.min(1, Math.max(0.02, (end - now) / (end - start)));
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Only how many: seeing the others' photos first would spoil your own. */
export function photosLine(photos: number): string {
  return photos === 0 ? "No photos yet" : `${plural(photos, "photo")} in`;
}

// Voting

/** The server sorts by votes, which would tell who is ahead before you have voted. */
export function votingOrder<T extends Submission>(submissions: T[], userId: string): T[] {
  const mine = ({ userId: owner }: T) => Number(owner === userId);
  return [...submissions].sort((a, b) => mine(a) - mine(b) || (a._id < b._id ? -1 : 1));
}

// Results

export type RallyResult<T> = {
  headline: string;
  /** Empty when no photos came in. */
  line: string;
  /** Shown big. Several in a tie, none without votes or with fewer than three photos. */
  winners: RankedPhoto<T>[];
  /** Everybody else, most votes first. */
  rows: RankedPhoto<T>[];
};
export type RankedPhoto<T> = Omit<T, "votes"> & {
  /** "3 votes" */
  votes: string;
  /** Share of all votes, 0 to 100. */
  percent: number;
};

/** With one or two photos there is nothing to stand out from. */
const MIN_PHOTOS_FOR_WINNER = 3;

export function resultOf<T extends Submission & { label: string }>(
  submissions: T[],
  {
    finished,
    userId,
  }: {
    /** Voting is over. */
    finished: boolean;
    userId: string;
  }
): RallyResult<T> {
  const sorted = [...submissions].sort((a, b) => b.votes.length - a.votes.length);
  const total = sorted.reduce((sum, { votes }) => sum + votes.length, 0);
  const photos = sorted.map((photo) => ({
    ...photo,
    votes: plural(photo.votes.length, "vote"),
    percent: total === 0 ? 0 : Math.round((photo.votes.length / total) * 100),
  }));

  if (photos.length === 0) {
    return { headline: "No photos came in", line: "", winners: [], rows: [] };
  }
  if (total === 0) {
    return {
      headline: finished ? "Nobody voted" : "No votes yet",
      line: plural(photos.length, "photo"),
      winners: [],
      rows: photos,
    };
  }

  const most = sorted[0].votes.length;
  const leading = sorted.filter(({ votes }) => votes.length === most).length;
  const tie = leading > 1;
  const { label, userId: leader } = sorted[0];

  let headline = "It’s a tie";
  if (!tie && leader === userId) headline = finished ? "You win" : "You’re ahead";
  else if (!tie) headline = `${label} ${finished ? "wins" : "is ahead"}`;

  const big = photos.length < MIN_PHOTOS_FOR_WINNER ? 0 : leading;
  return {
    headline,
    // Not "7 votes": right below "Lea wins" that would read as hers.
    line: total === 1 ? "1 person voted" : `${total} people voted`,
    winners: photos.slice(0, big),
    rows: photos.slice(big),
  };
}

type NamedPhoto = Submission & { label: string; username: string; imageUrl: string };
export type PhotoVotes = Bar & {
  /** "4 votes" */
  votes: string;
};

/** Every photo with who voted for it, like the answers of a question. Most votes first. */
export function votesByPhoto(photos: NamedPhoto[], members: Member[], userId: string): PhotoVotes[] {
  // A vote only holds an id, so people who left have a name only if they sent a photo.
  const nameOf = (id: string) =>
    members.find(({ user }) => user === id)?.name ??
    photos.find((photo) => photo.userId === id)?.username ??
    "Someone who left";
  const { winners, rows } = resultOf(photos, { finished: true, userId });
  return [...winners, ...rows].map(({ _id, label, imageUrl, votes, percent }, index) => {
    const voters = photos.find((photo) => photo._id === _id)?.votes ?? [];
    return {
      value: _id,
      label,
      imageUrl,
      votes,
      percent,
      count: voters.length,
      leading: index < winners.length,
      mine: voters.some(({ user }) => user === userId),
      users: voters.map(({ user }) => ({ userId: user, username: nameOf(user) })),
    };
  });
}
