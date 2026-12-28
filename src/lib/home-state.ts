// What Home says, as plain rules. Tests: node --test src/lib/home-state.test.ts

type Question = { userHasVoted: boolean; answers: { user: string }[] };
type Member = { user: string; name: string };

export type QuestionCard = {
  /** Active (black) while something is waiting for you. */
  tone: "active" | "plain";
  headline: string;
  /** Empty when the faces and the ring say it all. */
  line: string;
  action: "answer" | "results" | "start";
  /** Ids of the people whose faces show, you first. */
  answered: string[];
  /** How many answers are in, across all active questions. */
  ring: { done: number; total: number } | null;
};

/** Only people who are in the group today count, whoever else has answered. */
export function questionCard(
  questions: Question[],
  members: Member[],
  userId: string
): QuestionCard {
  if (questions.length === 0) {
    return {
      tone: "plain",
      headline: "No more questions :(",
      line: "",
      action: "start",
      answered: [],
      ring: null,
    };
  }

  const answers = questions.map((question) => new Set(question.answers.map(({ user }) => user)));
  const people = [...members].sort((a, b) => Number(b.user === userId) - Number(a.user === userId));
  const finished = people.filter(({ user }) => answers.every((users) => users.has(user)));
  const missing = people.filter((person) => !finished.includes(person));

  const total = questions.length;
  const mine = questions.filter((question) => question.userHasVoted).length;
  const allAnswers = members.length * total;
  const ring = {
    done: answers.reduce(
      (sum, users) => sum + members.filter(({ user }) => users.has(user)).length,
      0
    ),
    total: allAnswers,
  };
  const answered = finished.map(({ user }) => user);

  if (mine === total) {
    const everyone = missing.length === 0;
    return {
      tone: "plain",
      headline: everyone ? "Everyone answered" : "You’ve answered",
      line: everyone ? "" : `Waiting for ${listNames(missing.map(({ name }) => name.trim()))}`,
      action: "results",
      answered,
      ring,
    };
  }

  if (mine > 0) {
    const left = total - mine;
    return {
      tone: "active",
      headline: `${left} more ${left === 1 ? "question" : "questions"}`,
      line: `You’ve answered ${mine} of ${total}`,
      action: "answer",
      answered: [],
      ring,
    };
  }

  return {
    tone: "active",
    headline: total === 1 ? "Today’s question" : `${total} new questions`,
    line: "",
    action: "answer",
    answered,
    ring,
  };
}

/** "A", "A and B", "A, B and C", "A, B and 4 others". */
function listNames(names: string[]): string {
  if (names.length > 3) return `${names[0]}, ${names[1]} and ${names.length - 2} others`;
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** One line on a small card. `todo` is bold: something to do. */
export type FeatureLine = { text: string; todo: boolean };

/** The first of `order` that any of them is in: the one that needs you decides. */
function firstOf(order: FeatureLine[], lines: FeatureLine[]): FeatureLine {
  return (
    order.find(({ text, todo }) => lines.some((line) => line.text === text && line.todo === todo)) ??
    lines[0]
  );
}

type Rally = {
  status: string;
  submissions: { userId: string; votes: { user: string }[] }[];
  updatedAt: string;
};

const VOTE = { text: "Vote for a photo", todo: true };
const ADD_PHOTO = { text: "Add your photo", todo: true };
const WINNER_NEW = { text: "See who won", todo: true };
const VOTED = { text: "You’ve voted", todo: false };
const PHOTO_IN = { text: "Your photo is in", todo: false };
const NO_PHOTOS = { text: "No photos came in", todo: false };
const RALLY_ORDER = [VOTE, ADD_PHOTO, WINNER_NEW, VOTED, PHOTO_IN];

/**
 * `lastSeenAt`: when you last opened the Rally page.
 * `after`: what to say once there is nothing left to do or to see.
 */
export function rallyLine(
  rallies: Rally[],
  userId: string,
  lastSeenAt: string | null,
  after: string
): FeatureLine {
  if (rallies.length === 0) return { text: after, todo: false };

  const lines = rallies.map(({ status, submissions, updatedAt }) => {
    if (status === "results") {
      // A finished Rally isn't saved again, so this is when the winner came out.
      if (lastSeenAt && new Date(lastSeenAt) >= new Date(updatedAt)) {
        return { text: after, todo: false };
      }
      return submissions.length === 0 ? NO_PHOTOS : WINNER_NEW;
    }
    const sent = submissions.some((submission) => submission.userId === userId);
    if (status === "submission") return sent ? PHOTO_IN : ADD_PHOTO;

    if (submissions.some(({ votes }) => votes.some(({ user }) => user === userId))) return VOTED;
    if (submissions.some((submission) => submission.userId !== userId)) return VOTE;
    return sent ? PHOTO_IN : NO_PHOTOS;
  });

  return firstOf(RALLY_ORDER, lines);
}

type Jukebox = {
  userHasSubmitted: boolean;
  songs: { submittedBy: { _id: string } | null; userHasRated: boolean }[];
};

/**
 * What to show on the Jukebox card. Nothing before your own song is in, as on its
 * page, and not in the server's order, which would tell who is ahead.
 */
export function coversOf(
  jukebox:
    | { userHasSubmitted: boolean; songs: { _id: string; coverImageUrl?: string }[] }
    | undefined
): string[] {
  if (!jukebox?.userHasSubmitted) return [];
  return [...jukebox.songs]
    .sort((a, b) => (a._id < b._id ? -1 : 1))
    .flatMap(({ coverImageUrl }) => coverImageUrl || []);
}

const ADD_SONG = { text: "Add your song", todo: true };
const ALL_RATED = { text: "All songs rated", todo: false };
const SONG_IN = { text: "Your song is in", todo: false };

/** `opening`: when the next one opens, if there is a day for it. */
export function jukeboxLine(
  jukeboxes: Jukebox[],
  userId: string,
  opening: Date | null = null,
  now = new Date()
): FeatureLine {
  if (jukeboxes.length === 0) {
    if (!opening) return { text: "Nothing running", todo: false };
    const day =
      opening.toDateString() === now.toDateString()
        ? "today"
        : opening.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    return { text: `Next one ${day}`, todo: false };
  }

  const lines = jukeboxes.map(({ userHasSubmitted, songs }) => {
    if (!userHasSubmitted) return ADD_SONG;
    const toRate = songs.filter((song) => !song.userHasRated).length;
    if (toRate > 0) return { text: `Rate ${toRate} ${toRate === 1 ? "song" : "songs"}`, todo: true };
    return songs.some((song) => song.submittedBy?._id !== userId) ? ALL_RATED : SONG_IN;
  });

  const toRate = lines.filter((line) => line.todo && line !== ADD_SONG);
  return firstOf([ADD_SONG, ...toRate, ALL_RATED, SONG_IN], lines);
}
