// node --test src/lib/group-settings.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { GroupWithAdminDTO } from "./api/types/group.ts";
import {
  applyGroupPatch,
  changedSettings,
  daysLabel,
  jukeboxProblem,
  lastHere,
  lastSeen,
  photoboothLabel,
  nextAdmin,
  packsLabel,
  peopleInOrder,
} from "./group-settings.ts";

// Last seen, with local times: "yesterday" is a question of the calendar

const now = new Date(2026, 5, 10, 15, 0).getTime();
const seen = (...date: [number, number, number, number, number]) =>
  lastSeen(new Date(...date).toISOString(), now);

test("the server notes it every five minutes, so that long is now", () => {
  assert.equal(seen(2026, 5, 10, 14, 55), "Here now");
  assert.equal(seen(2026, 5, 10, 14, 53), "7 minutes ago");
  assert.equal(seen(2026, 5, 10, 16, 0), "Here now");
});

test("hours, days, months", () => {
  assert.equal(seen(2026, 5, 10, 13, 50), "1 hour ago");
  assert.equal(seen(2026, 5, 9, 16, 0), "23 hours ago");
  assert.equal(seen(2026, 5, 9, 14, 0), "Yesterday");
  assert.equal(seen(2026, 5, 8, 23, 0), "2 days ago");
  assert.equal(seen(2026, 4, 11, 15, 0), "30 days ago");
  assert.equal(seen(2026, 4, 1, 15, 0), "In May 2026");
  assert.equal(lastSeen(undefined, now), "Not here lately");
});

test("as a sentence", () => {
  assert.equal(lastHere("Yesterday"), "Last here yesterday");
  assert.equal(lastHere("In May 2026"), "Last here in May 2026");
  assert.equal(lastHere("Here now"), "Here now");
  assert.equal(lastHere("Not here lately"), "Not here lately");
});

const person = (user: string, joinedAt: string, lastOnline?: string) => ({
  user,
  joinedAt,
  lastOnline,
});

test("you first, then whoever was here last", () => {
  const people = [
    person("a", "2026-01-01"),
    person("b", "2026-01-01", "2026-06-01T10:00:00Z"),
    person("me", "2026-01-01", "2026-05-01T10:00:00Z"),
    person("c", "2026-01-01", "2026-06-02T10:00:00Z"),
  ];
  assert.deepEqual(
    peopleInOrder(people, "me").map(({ user }) => user),
    ["me", "c", "b", "a"]
  );
});

test("whoever joined first takes over, never the one who leaves", () => {
  const people = [
    person("a", "2026-01-01T00:00:00Z"),
    person("b", "2026-03-01T00:00:00Z"),
    person("c", "2026-02-01T00:00:00Z"),
  ];
  assert.equal(nextAdmin(people, "a")?.user, "c");
  assert.equal(nextAdmin(people, "b")?.user, "a");
  assert.equal(nextAdmin(people.slice(0, 1), "a"), undefined);
});

// Values on the rows

test("packs", () => {
  assert.equal(packsLabel(0), "None");
  assert.equal(packsLabel(1), "1 added");
});

test("days of the month", () => {
  assert.equal(daysLabel([15, 1]), "On the 1st and 15th");
  assert.equal(daysLabel([2, 3, 0]), "On the 2nd, 3rd and last day");
  assert.equal(daysLabel([11]), "On the 11th");
  assert.equal(daysLabel([12, 13]), "On the 12th and 13th");
  assert.equal(daysLabel([21, 22, 23]), "On the 21st, 22nd and 23rd");
  assert.equal(daysLabel([0]), "On the last day");
  assert.equal(daysLabel([0, 1, 2, 3]), "4 days a month");
  assert.equal(daysLabel([]), "Never");
});

// What gets saved

test("only what changed is sent", () => {
  const saved: { names: string[]; everyDays: number | null } = { names: ["Jukebox"], everyDays: 14 };
  assert.deepEqual(changedSettings(saved, { ...saved, everyDays: null }), { everyDays: null });
  assert.equal(changedSettings(saved, { ...saved }), null);
});

test("lists count as changed only when their content did", () => {
  const saved = { concurrent: ["A", "B"], activationDays: [1, 15] };
  assert.equal(changedSettings(saved, { concurrent: ["A", "B"], activationDays: [1, 15] }), null);
  assert.deepEqual(changedSettings(saved, { concurrent: ["B", "A"], activationDays: [1, 15] }), {
    concurrent: ["B", "A"],
  });
});

test("what is wrong with the Jukebox settings", () => {
  assert.equal(jukeboxProblem(["A"], [1]), null);
  assert.equal(jukeboxProblem(["A", "  "], [1]), "Every Jukebox needs a name.");
  assert.equal(jukeboxProblem(["A", "a "], [1]), "Two Jukeboxes can’t have the same name.");
  assert.equal(jukeboxProblem(["A"], []), "Pick at least one day.");
});

test("how often Photobooths come", () => {
  assert.deepEqual([0, 1, 2, 5, 7].map(photoboothLabel), [
    "Off",
    "Once a week",
    "Twice a week",
    "5 times a week",
    "Daily",
  ]);
});

// What the screen shows until the server has answered

const group = {
  name: "Friends",
  features: {
    questions: { settings: { questionsPerDay: 1, packs: ["starter"] } },
    rallies: { settings: { everyDays: 14 } },
    jukebox: { settings: { concurrent: ["Jukebox"], activationDays: [1] } },
    photobooth: { settings: { perWeek: 2 } },
  },
} as unknown as GroupWithAdminDTO;

test("saving one setting changes only that one on the screen", () => {
  const { features } = applyGroupPatch(group, { features: { rallies: { settings: { everyDays: 7 } } } });
  assert.deepEqual(features, { ...group.features, rallies: { settings: { everyDays: 7 } } });
});

test("the Photobooth setting shows right away too", () => {
  const { features } = applyGroupPatch(group, { features: { photobooth: { settings: { perWeek: 0 } } } });
  assert.deepEqual(features, { ...group.features, photobooth: { settings: { perWeek: 0 } } });
});

test("a group from before the Photobooth stays without one", () => {
  const { photobooth: _, ...features } = group.features;
  const patched = applyGroupPatch({ ...group, features }, { features: { rallies: { settings: { everyDays: 7 } } } });
  assert.equal("photobooth" in patched.features, false);
});

test("a new name leaves the settings alone", () => {
  const patched = applyGroupPatch(group, { name: "Best friends" });
  assert.equal(patched.name, "Best friends");
  assert.equal(patched.features, group.features);
});
