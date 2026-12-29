// node --test src/lib/history.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { dayLine, historyRows, nothingFound } from "./history.ts";

const NOW = new Date(2026, 11, 24, 12);
let count = 0;
/** Months count from 0. */
const question = (year: number, month: number, day: number) => ({
  type: "question" as const,
  _id: `q${count++}`,
  title: "Who?",
  date: new Date(year, month, day, 9).toISOString(),
});

test("grouped by month, with the year only when it isn't this one", () => {
  const rows = historyRows(
    [question(2026, 11, 22), question(2026, 11, 9), question(2026, 10, 28), question(2024, 2, 1), question(2023, 2, 1)],
    NOW
  );
  assert.deepEqual(
    rows.map((row) => (row.type === "month" ? row.title : `${row.weekday} ${row.day}`)),
    ["December", "Tue 22", "Wed 9", "November", "Sat 28", "March 2024", "Fri 1", "March 2023", "Wed 1"]
  );
});

test("the first and last question of a month are the ends of its card", () => {
  const rows = historyRows(
    [question(2026, 11, 22), question(2026, 11, 22), question(2026, 11, 9), question(2026, 10, 28)],
    NOW
  );
  assert.deepEqual(
    rows.flatMap((row) => (row.type === "month" ? [] : [[row.first, row.last]])),
    [
      [true, false],
      [false, false],
      [false, true],
      [true, true],
    ]
  );
});

test("read out", () => {
  const entry = question(2026, 11, 22);
  const label = (type: "question" | "rally") => {
    const [, row] = historyRows([{ ...entry, type }], NOW);
    return row.type !== "month" && row.label;
  };
  assert.equal(label("question"), "Who?, 22 December");
  assert.equal(label("rally"), "Rally: Who?, 22 December");
});

test("a Rally has its own day, also next to a question of the same day", () => {
  const photo = { _id: "p", url: "https://example.com/p" };
  const rows = historyRows(
    [question(2026, 11, 22), { ...question(2026, 11, 22), type: "rally", photo }],
    NOW
  );
  assert.deepEqual(
    rows.map((row) => (row.type === "month" ? row.title : [row.type, row.day, row.photo])),
    ["December", ["question", 22, undefined], ["rally", 22, photo]]
  );
});

test("a Photobooth, with a few of its photos", () => {
  const photos = [{ _id: "p", url: "https://example.com/p" }];
  const [, row] = historyRows(
    [{ ...question(2026, 11, 22), type: "photobooth", title: "Photobooth", photos }],
    NOW
  );
  assert.ok(row.type === "photobooth");
  assert.equal(row.label, "Photobooth, 22 December");
  assert.deepEqual(row.photos, photos);
});

test("the day of an old Rally", () => {
  assert.equal(dayLine(new Date(2026, 11, 22, 9).toISOString(), NOW), "22 December");
  assert.equal(dayLine(new Date(2024, 2, 1, 9).toISOString(), NOW), "1 March 2024");
});

test("no history", () => {
  assert.deepEqual(historyRows([], NOW), []);
});

test("nothing yet is not the same as nothing found", () => {
  assert.equal(nothingFound("", 0), null);
  assert.deepEqual(nothingFound("zebra", 0), {
    title: "Nothing about “zebra”",
    line: "Try another word, or look through everything.",
    action: "Clear search",
  });
  assert.deepEqual(nothingFound("", 2), {
    title: "Nothing found",
    line: "Nothing fits these filters.",
    action: "Clear filters",
  });
  assert.deepEqual(nothingFound("zebra", 1), {
    title: "Nothing about “zebra”",
    line: "Your filters are on too. Look through everything instead.",
    action: "Clear search and filters",
  });
});
