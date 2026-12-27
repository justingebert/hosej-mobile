// What the question pages show, as plain rules. Tests: node --test src/lib/question-state.test.ts

type Question = {
  questionType: string;
  multiSelect: boolean;
  options?: unknown[];
  canAddOptions?: boolean;
  pairing?: { mode: string; keySource: string; keys?: string[]; values: string[] };
};
type Member = { user: string; name: string; avatarUrl?: string; joinedAt: string };
type ResultUser = { userId: string; username: string; avatarUrl?: string };
type Result<U = ResultUser> = { option: string; count: number; users: U[] };
type Draft = string[] | Record<string, string>;

/** How wide the content of the page is, and the phone's text size. */
type Page = { width: number; fontScale: number };

// Choices

export type Choice = { value: string; label: string; imageUrl?: string };

/** The answers to choose from. The server cuts off spaces around a vote, so they go here too. */
export function choicesOf({ options = [] }: { options?: unknown[] }): Choice[] {
  const seen = new Set<string>();
  return (options as (string | { key: string; url: string } | { name: string })[])
    .map((option, index): Choice => {
      if (typeof option === "object" && "key" in option) {
        return { value: option.key, label: `Picture ${index + 1}`, imageUrl: option.url };
      }
      // Very old questions about people store { name }.
      const text = (typeof option === "object" ? option.name : option).trim();
      return { value: text, label: text };
    })
    .filter(({ value }) => value && !seen.has(value) && seen.add(value));
}

// Layout

export type Layout =
  | "two"
  | "short"
  | "long"
  | "many"
  | "people"
  | "rating"
  | "text"
  | "pairing"
  | "pictures";

const LAYOUTS: Record<string, Layout> = {
  users: "people",
  rating: "rating",
  text: "text",
  pairing: "pairing",
  image: "pictures",
};

/** `withField`: there is one more place below the answers, to type a missing one. */
export function layoutOf(
  question: Question,
  { width, fontScale }: Page,
  withField = false
): Layout {
  const layout = LAYOUTS[question.questionType];
  if (layout) return layout;
  if (question.multiSelect) return "many";

  const labels = choicesOf(question).map(({ label }) => label);
  const fit = (size: number, room: number, lines: number) =>
    labels.every((label) => textLines(label, size, room) <= lines);

  // Two big cards fill the page, there would be no room for the field.
  if (labels.length === 2 && !withField) {
    return fit(40 * Math.min(fontScale, 1.3), width - 48, 3) ? "two" : "long";
  }
  const places = labels.length + (withField ? 1 : 0);
  return places <= 6 && fit(22 * Math.min(fontScale, 2), width - 44, 1) ? "short" : "long";
}

/** The size of the result bars. The big ones need room for the share next to the answer. */
export function barSize(layout: Layout, labels: string[], { width, fontScale }: Page) {
  if (layout === "two") {
    const size = 28 * Math.min(fontScale, 1.3);
    return labels.every((label) => textLines(label, size, width - 48 - size * 5) <= 2)
      ? "two"
      : "long";
  }
  return layout === "short" || layout === "many" ? layout : "long";
}

/**
 * About how many lines a bold text takes. Infinity when a word is wider than the
 * line and would break in the middle.
 */
export function textLines(text: string, size: number, width: number): number {
  const room = width / size;
  let lines = 1;
  let used = 0;
  for (const word of text.split(/\s+/)) {
    // A line can also break after a dash or a slash.
    (word.match(/[^-/]+[-/]*|[-/]+/g) ?? []).forEach((part, index) => {
      const space = index === 0 && used > 0 ? 0.26 : 0;
      const wide = [...part].reduce((sum, char) => sum + charWidth(char), 0);
      if (wide > room) lines = Infinity;
      if (used + space + wide > room) {
        lines += 1;
        used = wide;
      } else {
        used += space + wide;
      }
    });
  }
  return lines;
}

/** In parts of the text size, measured on the system font. */
function charWidth(char: string) {
  if (char > "\u2e7f") return 1.2;
  if ("iljI.,:;!|'’".includes(char)) return 0.26;
  if ("frt()-\"“”/".includes(char)) return 0.36;
  if ("mwMW".includes(char)) return 0.86;
  return char === char.toLowerCase() ? 0.56 : 0.68;
}

// Voting

/** Who or what gets a match. Two people can have the same name, and share a row then. */
export const pairingKeys = ({ pairing }: Pick<Question, "pairing">) => [...new Set(pairing?.keys)];

/** Stands for the typed answer in a draft. No real answer is empty. */
export const NEW_ANSWER = "";

/**
 * The answers that are picked. The typed one stays `NEW_ANSWER`, unless it is the
 * same as an existing one: then it is that one.
 */
export function picksOf(question: Question, draft: Draft | undefined, typed: string): string[] {
  const values = choicesOf(question).map(({ value }) => value);
  const text = question.canAddOptions ? typed.trim() : "";
  const same = values.find((value) => value.toLowerCase() === text.toLowerCase());
  const picked = (Array.isArray(draft) ? draft : []).map((value) =>
    value === NEW_ANSWER ? (same ?? NEW_ANSWER) : value
  );
  return [...new Set(picked)].filter((value) =>
    value === NEW_ANSWER ? text !== "" : values.includes(value)
  );
}

/**
 * What the button says, and what it sends. No response: nothing to send yet.
 * `typed` is the text in the field for a missing answer.
 */
export function voteOf(
  question: Question,
  draft: Draft | undefined,
  myName: string,
  typed = ""
): { label: string; response: Draft | null; newOption?: string } {
  const { questionType, multiSelect, pairing } = question;

  if (pairing) {
    const pairs = draft && !Array.isArray(draft) ? draft : {};
    const keys = pairingKeys(question);
    // Where every match can be used once, there may be fewer of them than people.
    const needed =
      pairing.mode === "exclusive" ? Math.min(keys.length, new Set(pairing.values).size) : keys.length;
    const left = needed - Object.keys(pairs).length;
    if (left <= 0) return { label: "Vote", response: pairs };
    const people = left === 1 ? "person " : "people ";
    return { label: `${left} ${pairing.keySource === "members" ? people : ""}left`, response: null };
  }

  if (questionType === "text") {
    const text = Array.isArray(draft) ? draft[0]?.trim() : undefined;
    return { label: "Send answer", response: text ? [text] : null };
  }

  const picks = picksOf(question, draft, typed);
  const newOption = picks.includes(NEW_ANSWER) ? typed.trim() : undefined;
  const picked = picks.map((value) => (value === NEW_ANSWER ? typed.trim() : value));
  const [one, many, none] = WORDS[questionType] ?? ["answer", "answers", "Pick an answer"];
  if (picked.length === 0) return { label: none, response: null };

  const [value] = picked;
  const label = multiSelect
    ? `Vote for ${picked.length} ${picked.length === 1 ? one : many}`
    : questionType === "rating"
      ? `Vote ${value}`
      : questionType === "image"
        ? "Vote for this picture"
        : questionType === "users" && value === myName.trim()
          ? "Vote for yourself"
          : value.length <= 24
            ? `Vote for ${value}`
            : "Vote";
  return { label, response: picked, ...(newOption ? { newOption } : {}) };
}

const WORDS: Record<string, [one: string, many: string, none: string]> = {
  users: ["person", "people", "Pick someone"],
  image: ["picture", "pictures", "Pick a picture"],
  rating: ["number", "numbers", "Pick a number"],
};

/** The matches someone can still get. */
export function valuesFor(question: Question, pairs: Record<string, string>, key: string): string[] {
  const values = [...new Set(question.pairing?.values)];
  if (question.pairing?.mode !== "exclusive") return values;
  return values.filter((value) =>
    Object.entries(pairs).every(([other, taken]) => other === key || taken !== value)
  );
}

// Results

/** One row per name, see `pairingKeys`. */
export const pairingRows = <Row extends { key: string }>(rows: Row[] = []) =>
  rows.filter(({ key }, index) => rows.findIndex((row) => row.key === key) === index);

export type Bar = Choice & {
  count: number;
  /** 0 to 100, of everyone who voted. */
  percent: number;
  /** Has the most votes. In a tie, all of them. */
  leading: boolean;
  mine: boolean;
  users: ResultUser[];
};

const percentOf = (count: number, total: number) =>
  total === 0 ? 0 : Math.round((count / total) * 100);

/** The answers that got votes, most first. */
export function barsOf(
  choices: Choice[],
  {
    results,
    totalVotes,
    multiSelect,
  }: { results: Result[]; totalVotes: number; multiSelect: boolean },
  userId: string
): Bar[] {
  const most = Math.max(...results.map(({ count }) => count));
  const bars = results
    .map(({ option, count, users }) => {
      const place = choices.findIndex(({ value, imageUrl }) =>
        imageUrl ? isPicture(option, value) : value === option.trim()
      );
      return {
        ...(choices[place] ?? { value: option, label: option }),
        place: place < 0 ? choices.length : place,
        count,
        percent: percentOf(count, totalVotes),
        leading: count === most,
        mine: users.some((user) => user.userId === userId),
        users,
      };
    })
    .sort((a, b) => b.count - a.count || a.place - b.place)
    .map(({ place: _, ...bar }) => bar);

  // 7 of 8 would be 88 and 13.
  if (bars.length === 2 && !multiSelect && bars[0].count + bars[1].count === totalVotes) {
    bars[1].percent = 100 - bars[0].percent;
  }
  return bars;
}

/** The server gives a picture's votes with a signed link instead of its key. */
function isPicture(link: string, key: string) {
  return decodeURIComponent(link.split("?")[0]).endsWith(key);
}

export function ratingOf(results: Result<{ userId: string }>[], userId: string) {
  const total = results.reduce((sum, { count }) => sum + count, 0);
  const most = Math.max(...results.map(({ count }) => count));
  const sum = results.reduce((all, { option, count }) => all + Number(option) * count, 0);

  const columns = Array.from({ length: 10 }, (_, index) => {
    const result = results.find(({ option }) => Number(option) === index + 1);
    const count = result?.count ?? 0;
    return {
      number: index + 1,
      percent: percentOf(count, total),
      /** Of the tallest column. */
      height: count === 0 ? 0 : count / most,
      mine: !!result?.users.some((user) => user.userId === userId),
    };
  });

  return {
    average: (sum / total).toFixed(1).replace(".0", ""),
    mine: columns.find(({ mine }) => mine)?.number ?? null,
    columns,
  };
}

/** What someone got most often in a pairing. Expects the most frequent first. */
export function topPick(counts: { value: string; count: number }[], totalVotes: number) {
  if (counts.length === 0) return null;
  const [{ value, count }] = counts;
  const more = counts.filter((other) => other.count === count).length - 1;
  return {
    detail: more > 0 ? `${value} and ${more} more` : value,
    percent: percentOf(count, totalVotes),
  };
}

// People

export type Voter = {
  /** null: the account was deleted. */
  id: string | null;
  name: string;
  /** The name, or "You". */
  label: string;
  avatarUrl?: string;
};

const DELETED: Voter = { id: null, name: "Deleted user", label: "Deleted user" };
const isDeleted = (name: string) => name.endsWith(" (deleted)");

export function personOf(user: ResultUser, members: Member[], userId: string): Voter {
  if (user.userId === "unknown" || isDeleted(user.username)) return DELETED;
  const member = members.find((other) => other.user === user.userId);
  const name = (member?.name ?? user.username).trim();
  return {
    id: user.userId,
    name,
    label: user.userId === userId ? "You" : name,
    avatarUrl: member?.avatarUrl ?? user.avatarUrl,
  };
}

/** Questions about people store names only. Someone who left has no photo. */
export function personByName(name: string, people: Voter[]): Voter {
  const wanted = name.trim();
  if (isDeleted(wanted)) return DELETED;
  return (
    people.find((person) => person.name === wanted) ?? { id: wanted, name: wanted, label: wanted }
  );
}

/** Who added an answer while voting. null: it was there from the start. */
export function addedLine(
  value: string,
  { addedOptions = [] }: { addedOptions?: { user: string; option: string }[] },
  people: Voter[],
  userId: string
): string | null {
  const added = addedOptions.find(({ option }) => option === value);
  if (!added) return null;
  if (added.user === userId) return "Added by you";
  // Whoever added it voted for it too. Not found by id: the account was deleted.
  return `Added by ${(people.find(({ id }) => id === added.user) ?? DELETED).label}`;
}

/** You first, then in the order of the group, then people who left it. */
function sortPeople<T>(list: T[], members: Member[], userId: string, idOf: (item: T) => string | null) {
  const place = (item: T) => {
    const id = idOf(item);
    if (id === userId) return -1;
    const index = members.findIndex(({ user }) => user === id);
    return index < 0 ? members.length : index;
  };
  return [...list].sort((a, b) => place(a) - place(b));
}

/** Everyone who voted, and who could have. */
export function turnout(
  users: ResultUser[],
  members: Member[],
  userId: string,
  { active, usedAt }: { active: boolean; usedAt?: string }
) {
  const voters = [...new Map(users.map((user) => [user.userId, user])).values()];
  const others = members.filter(({ user }) => !voters.some((voter) => voter.userId === user));
  // Whoever joined after an old question couldn't answer it.
  const missing = others.filter(
    ({ joinedAt }) => active || (usedAt && new Date(joinedAt) <= new Date(usedAt))
  );
  const people = (list: ResultUser[]) =>
    sortPeople(list, members, userId, (user) => user.userId).map((user) =>
      personOf(user, members, userId)
    );

  return {
    voted: people(voters),
    missing: people(missing.map(({ user, name }) => ({ userId: user, username: name }))),
    /** False when nobody can say how many people there were. */
    certain: missing.length === others.length,
  };
}

export function votedLine(voted: number, missing: number, certain: boolean): string {
  if (voted === 0) return "Nobody voted";
  return certain ? `${voted} of ${voted + missing} voted` : `${voted} voted`;
}

/** Everyone who voted, with all they picked. */
export function answersByPerson(bars: Bar[], members: Member[], userId: string) {
  const rows = new Map<string, { person: Voter; answers: Bar[] }>();
  bars.forEach((bar, index) =>
    bar.users.forEach((user, place) => {
      // Accounts the server no longer knows all share the id "unknown".
      const key = user.userId === "unknown" ? `unknown-${index}-${place}` : user.userId;
      const row = rows.get(key) ?? { person: personOf(user, members, userId), answers: [] };
      row.answers.push(bar);
      rows.set(key, row);
    })
  );
  return sortPeople([...rows.values()], members, userId, ({ person }) => person.id);
}
