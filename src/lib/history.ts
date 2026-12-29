// The list of old questions, Rallies and Photobooths. Tests: node --test src/lib/history.test.ts
type Entry = {
  type: "question" | "rally" | "photobooth";
  _id: string;
  title: string;
  date: string;
  photo?: { _id: string; url: string };
  photos?: { _id: string; url: string }[];
};

export type HistoryRow =
  | { type: "month"; key: string; title: string }
  | {
      type: Entry["type"];
      key: string;
      title: string;
      photo?: Entry["photo"];
      photos?: Entry["photos"];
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

/** "22 December", with the year when it isn't this one. */
export function dayLine(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const day = `${date.getDate()} ${MONTHS[date.getMonth()]}`;
  return date.getFullYear() === now.getFullYear() ? day : `${day} ${date.getFullYear()}`;
}

/** Months and what happened in them in one flat list, in the order the entries come in. */
export function historyRows(entries: Entry[], now: Date): HistoryRow[] {
  const dates = entries.map(({ date }) => new Date(date));
  const monthOf = (index: number) =>
    dates[index] && `${dates[index].getFullYear()}-${dates[index].getMonth()}`;

  return entries.flatMap(({ type, _id, title, photo, photos }, index) => {
    const date = dates[index];
    const month = MONTHS[date.getMonth()];
    const first = monthOf(index) !== monthOf(index - 1);
    const row: HistoryRow = {
      type,
      key: _id,
      title,
      photo,
      photos,
      day: date.getDate(),
      weekday: WEEKDAYS[date.getDay()],
      first,
      last: monthOf(index) !== monthOf(index + 1),
      label: `${type === "rally" ? "Rally: " : ""}${title}, ${date.getDate()} ${month}`,
    };
    if (!first) return [row];

    const year = date.getFullYear();
    const heading = year === now.getFullYear() ? month : `${month} ${year}`;
    return [{ type: "month", key: `${year}-${month}`, title: heading }, row];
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
      line: "Nothing fits these filters.",
      action: "Clear filters",
    };
  }
  return null;
}
