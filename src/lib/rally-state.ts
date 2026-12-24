// What the Rally page shows, as plain rules. Tests: node --test src/lib/rally-state.test.ts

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

export type Stage = "collecting" | "sent" | "voting" | "results";

export function stageOf(rally: Pick<Rally, "status" | "submissions">, userId: string): Stage {
  const { hasSubmitted, hasVoted } = deriveUserState(rally, userId);
  if (rally.status === "submission") return hasSubmitted ? "sent" : "collecting";
  if (rally.status === "results" || hasVoted || rally.submissions.length === 0) return "results";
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
    return rally.status === "results" ? 2 : 3;
  };
  return [...rallies].sort((a, b) => rank(a) - rank(b))[0];
}

// Collecting photos

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Rough on purpose. The server closes a Rally the next time its daily job runs,
 * up to a day after `submissionEnd`, and takes photos until then. A countdown
 * would reach zero while everything is still open.
 */
export function deriveSubmissionWindow(
  { submissionEnd }: Pick<Rally, "submissionEnd">,
  now = Date.now()
): string | null {
  if (!submissionEnd) return null;
  const days = Math.floor((new Date(submissionEnd).getTime() - now) / DAY_MS);
  if (days < 1) return "Closing soon";
  return `About ${days} ${days === 1 ? "day" : "days"} left`;
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** Only how many: seeing the others' photos first would spoil your own. */
export function collecting(rally: Rally, now?: number): { count: string; line: string } {
  const count = rally.submissions.length;
  const left = deriveSubmissionWindow(rally, now);
  return {
    count: count === 0 ? "No photos yet" : `${plural(count, "photo")} ${count === 1 ? "is" : "are"} in`,
    line: `${left ? `${left}. ` : ""}You’ll see ${count > 1 ? "them" : "all photos"} once voting starts.`,
  };
}

export function sentLine(rally: Rally, now?: number): string {
  if (rally.status !== "submission") return "Nobody else sent one. The others can vote for it now.";
  const left = deriveSubmissionWindow(rally, now)?.toLowerCase();
  const photos = plural(rally.submissions.length, "photo");
  return `${photos} so far${left ? `, ${left}` : ""}. Voting starts after that.`;
}

/** As big as fits on about half a page. `lines`: how many it takes at a size. */
export function taskSize(lines: (size: number) => number): 60 | 48 | 34 | 28 {
  return ([60, 48, 34] as const).find((size) => size * lines(size) <= 250) ?? 28;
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
    task,
    finished,
    userId,
    members,
  }: {
    task: string;
    /** Voting is over. */
    finished: boolean;
    userId: string;
    /** Missing while the group isn't loaded. */
    members?: { user: string }[];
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
    return { headline: "No photos came in", line: task.trim(), winners: [], rows: [] };
  }
  if (total === 0) {
    return {
      headline: finished ? "Nobody voted" : "No votes yet",
      line: withTask(task, plural(photos.length, "photo")),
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

  let line = haveVoted(sorted, members);
  if (finished) {
    line = tie
      ? `${plural(most, "vote")} each`
      : total === 1
        ? "1 vote"
        : `${most} of ${total} votes`;
  }

  const big = photos.length < MIN_PHOTOS_FOR_WINNER ? 0 : leading;
  return {
    headline,
    line: withTask(task, line),
    winners: photos.slice(0, big),
    rows: photos.slice(big),
  };
}

/** Only people who are in the group today count, as on Home. */
function haveVoted(submissions: Submission[], members?: { user: string }[]): string {
  const voters = new Set(submissions.flatMap(({ votes }) => votes.map(({ user }) => user)));
  const voted = members ? members.filter(({ user }) => voters.has(user)).length : voters.size;
  return `${voted}${members ? ` of ${members.length}` : ""} ${voted === 1 ? "has" : "have"} voted`;
}

function withTask(task: string, rest: string): string {
  const text = task.trim();
  return /[.,:;!?…]$/.test(text) ? `${text} ${rest}` : `${text}, ${rest}`;
}
