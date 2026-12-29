// node --test src/lib/group-stats.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dayNumber,
  hasNothingToCount,
  personNamed,
  places,
  questionsLeft,
  ringParts,
} from "./group-stats.ts";

const at = (iso: string) => Date.parse(iso);

test("the day a group starts is day 1", () => {
  const start = "2026-03-01T12:00:00Z";
  assert.equal(dayNumber(start, at("2026-03-01T12:00:05Z")), 1);
  assert.equal(dayNumber(start, at("2026-03-02T11:59:00Z")), 1);
  assert.equal(dayNumber(start, at("2026-03-02T12:00:00Z")), 2);
});

test("a phone with the wrong time still says day 1", () => {
  assert.equal(dayNumber("2026-03-01T12:00:00Z", at("2026-02-01T12:00:00Z")), 1);
});

const fresh = { messagesCount: 0, questionsByUser: [], rallyWins: [] };

test("nothing to count until somebody did something", () => {
  assert.equal(hasNothingToCount(fresh, [{ points: 0 }, { points: 0 }]), true);
  assert.equal(hasNothingToCount(fresh, [{ points: 0 }, { points: 1 }]), false);
  assert.equal(hasNothingToCount({ ...fresh, messagesCount: 1 }, [{ points: 0 }]), false);
});

test("an old group stays old when everyone with points has left", () => {
  const stats = { ...fresh, questionsByUser: [{ username: "Ada", count: 2 }] };
  assert.equal(hasNothingToCount(stats, [{ points: 0 }]), false);
});

// Questions left

const left = (
  questionsLeftCount: number,
  selfCreatedLeftCount: number,
  settings: { questionCount: number; packQuestions?: "ifNeeded" | "always" | "never" } = {
    questionCount: 1,
  }
) =>
  questionsLeft({ questionsLeftCount, selfCreatedLeftCount }, settings);

test("how long they last depends on the questions a day", () => {
  assert.deepEqual(left(64, 9), {
    left: 64,
    title: "64 questions left",
    enough: "Enough for about 9 weeks",
    fromPacks: 55,
    own: 9,
  });
  assert.equal(left(64, 9, { questionCount: 2 }).enough, "Enough for about 5 weeks");
  assert.equal(left(7, 0, { questionCount: 3 }).enough, "Enough for about 3 days");
  assert.equal(
    left(64, 9, { questionCount: 2, packQuestions: "always" }).enough,
    "Enough for about 5 weeks"
  );
});

test("without packs only the group's own questions are left", () => {
  const settings = { questionCount: 1, packQuestions: "never" } as const;
  assert.equal(left(64, 9, settings).title, "9 questions left");
  assert.equal(left(64, 9, settings).enough, "Enough for about 9 days");
  assert.equal(left(55, 0, settings).title, "No questions left");
  assert.equal(left(55, 0, settings).enough, null);
});

test("days under two weeks", () => {
  assert.equal(left(5, 0).enough, "Enough for about 5 days");
  assert.equal(left(13, 0).enough, "Enough for about 13 days");
  assert.equal(left(14, 0).enough, "Enough for about 2 weeks");
  assert.equal(left(1, 1).enough, "Enough for about 1 day");
});

test("one and none", () => {
  assert.equal(left(1, 1).title, "1 question left");
  assert.equal(left(1200, 0).title, "1,200 questions left");
  assert.equal(left(0, 0).title, "No questions left");
  assert.equal(left(0, 0).enough, null);
});

// Rings

const items = (...values: number[]) => values.map((value, i) => ({ label: `P${i}`, value }));

test("biggest first, nothing without a value", () => {
  assert.deepEqual(ringParts(items(2, 0, 7)), [
    { label: "P2", value: 7 },
    { label: "P0", value: 2 },
  ]);
});

test("ten fit, with eleven the smallest become Others", () => {
  assert.equal(ringParts(items(...Array(10).fill(3))).length, 10);
  const parts = ringParts(items(20, 19, 18, 17, 16, 15, 14, 13, 12, 2, 1));
  assert.equal(parts.length, 10);
  assert.deepEqual(parts[9], { label: "Others", value: 3 });
});

// Leaderboard

test("same points, same place, and the next place is skipped", () => {
  const people = [{ points: 5 }, { points: 9 }, { points: 9 }, { points: 0 }];
  assert.deepEqual(
    places(people).map(({ place, member }) => [place, member.points]),
    [
      [1, 9],
      [1, 9],
      [3, 5],
      [4, 0],
    ]
  );
});

// The server only sends names

const members = [
  { user: "1", name: "Ada", avatarUrl: "ada.jpg" },
  { user: "2", name: "Bo" },
  { user: "3", name: "Bo" },
];

test("a name is matched to someone in the group", () => {
  assert.deepEqual(personNamed("Ada", members, "2"), { id: "1", name: "Ada", avatarUrl: "ada.jpg" });
  assert.equal(personNamed("Ada", members, "1").name, "You");
});

test("two people with the same name: nobody is guessed", () => {
  assert.deepEqual(personNamed("Bo", members, "2"), { id: "Bo", name: "Bo" });
});

test("people who left keep their name, deleted accounts don't", () => {
  assert.deepEqual(personNamed("Cy", members, "1"), { id: "Cy", name: "Cy" });
  assert.deepEqual(personNamed("Di (deleted)", members, "1"), { id: null, name: "Deleted user" });
});
