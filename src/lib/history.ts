// The list of old questions. Tests: node --test src/lib/history.test.ts
type Question = { _id: string; question: string; usedAt?: string; createdAt: string };

export type HistoryRow =
  | { type: "month"; key: string; title: string }
  | {
      type: "question";
      key: string;
      question: string;
      day: number;
      weekday: string;
      /** The ends of the month's card. */
      first: boolean;
      last: boolean;
      /** What a screen reader says. */
      label: string;
    };

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** Months and their questions in one flat list, in the order the questions come in. */
export function historyRows(questions: Question[], now: Date): HistoryRow[] {
  const dates = questions.map(({ usedAt, createdAt }) => new Date(usedAt ?? createdAt));
  const monthOf = (index: number) =>
    dates[index] && `${dates[index].getFullYear()}-${dates[index].getMonth()}`;

  return questions.flatMap(({ _id, question }, index) => {
    const date = dates[index];
    const month = MONTHS[date.getMonth()];
    const first = monthOf(index) !== monthOf(index - 1);
    const row: HistoryRow = {
      type: "question",
      key: _id,
      question,
      day: date.getDate(),
      weekday: WEEKDAYS[date.getDay()],
      first,
      last: monthOf(index) !== monthOf(index + 1),
      label: `${question}, ${date.getDate()} ${month}`,
    };
    if (!first) return [row];

    const year = date.getFullYear();
    const title = year === now.getFullYear() ? month : `${month} ${year}`;
    return [{ type: "month", key: `${year}-${month}`, title }, row];
  });
}

/** What an empty list says while searching or filtering. null: there is no history yet. */
export function nothingFound(search: string, filters: number) {
  if (search) {
    return {
      title: `Nothing about “${search}”`,
      line:
        filters > 0
          ? "Your filters are on too. Look through everything instead."
          : "Try another word, or look through everything.",
      action: filters > 0 ? "Clear search and filters" : "Clear search",
    };
  }
  if (filters > 0) {
    return {
      title: "Nothing found",
      line: "No question fits these filters.",
      action: "Clear filters",
    };
  }
  return null;
}
