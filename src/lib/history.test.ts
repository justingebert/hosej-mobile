// node --test src/lib/history.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { historyRows, nothingFound } from "./history.ts";

const NOW = new Date(2026, 11, 24, 12);
let count = 0;
/** Months count from 0. */
const question = (year: number, month: number, day: number) => ({
  _id: `q${count++}`,
  question: "Who?",
  usedAt: new Date(year, month, day, 9).toISOString(),
  createdAt: new Date(2020, 0, 1).toISOString(),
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
    rows.flatMap((row) => (row.type === "question" ? [[row.first, row.last]] : [])),
    [
      [true, false],
      [false, false],
      [false, true],
      [true, true],
    ]
  );
});

test("read out", () => {
  const [, row] = historyRows([question(2026, 11, 22)], NOW);
  assert.equal(row.type === "question" && row.label, "Who?, 22 December");
});

test("a question without a day of its own counts from when it was written", () => {
  const [month] = historyRows([{ ...question(2026, 11, 22), usedAt: undefined }], NOW);
  assert.equal(month.type === "month" && month.title, "January 2020");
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
    line: "No question fits these filters.",
    action: "Clear filters",
  });
  assert.deepEqual(nothingFound("zebra", 1), {
    title: "Nothing about “zebra”",
    line: "Your filters are on too. Look through everything instead.",
    action: "Clear search and filters",
  });
});
