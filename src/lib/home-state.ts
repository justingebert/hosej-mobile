// What Home says, as plain rules. Tests: node --test src/lib/home-state.test.ts

type Question = { userHasVoted: boolean; answers: { user: string }[] };
type Member = { user: string; name: string };

export type QuestionCard = {
  /** Active (black) while something is waiting for you. */
  tone: "active" | "plain";
  headline: string;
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
      headline: "No question today",
      line: "Start the next one or write your own.",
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
      line: !everyone
        ? `Waiting for ${listNames(missing.map(({ name }) => name.trim()))}`
        : allAnswers === 1
          ? "Your answer is in"
          : `All ${allAnswers} answers are in`,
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
    line:
      answered.length === 0
        ? "Nobody has answered yet"
        : `${answered.length} of ${members.length} ${answered.length === 1 ? "has" : "have"} answered`,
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
const WINNER_SEEN = { text: "See who won", todo: false };
const NO_PHOTOS = { text: "No photos came in", todo: false };
const RALLY_ORDER = [VOTE, ADD_PHOTO, WINNER_NEW, VOTED, PHOTO_IN, WINNER_SEEN];

/** `lastSeenAt`: when you last opened the Rally page. */
export function rallyLine(
  rallies: Rally[],
  userId: string,
  lastSeenAt: string | null
): FeatureLine {
  if (rallies.length === 0) return { text: "Start a Rally", todo: false };

  const lines = rallies.map(({ status, submissions, updatedAt }) => {
    if (status === "results") {
      if (submissions.length === 0) return NO_PHOTOS;
      // A finished Rally isn't saved again, so this is when the winner came out.
      return lastSeenAt && new Date(lastSeenAt) >= new Date(updatedAt) ? WINNER_SEEN : WINNER_NEW;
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

const ADD_SONG = { text: "Add your song", todo: true };
const ALL_RATED = { text: "All songs rated", todo: false };
const SONG_IN = { text: "Your song is in", todo: false };

export function jukeboxLine(jukeboxes: Jukebox[], userId: string): FeatureLine {
  if (jukeboxes.length === 0) return { text: "Nothing running", todo: false };

  const lines = jukeboxes.map(({ userHasSubmitted, songs }) => {
    if (!userHasSubmitted) return ADD_SONG;
    const toRate = songs.filter((song) => !song.userHasRated).length;
    if (toRate > 0) return { text: `Rate ${toRate} ${toRate === 1 ? "song" : "songs"}`, todo: true };
    return songs.some((song) => song.submittedBy?._id !== userId) ? ALL_RATED : SONG_IN;
  });

  const toRate = lines.filter((line) => line.todo && line !== ADD_SONG);
  return firstOf([ADD_SONG, ...toRate, ALL_RATED, SONG_IN], lines);
}
