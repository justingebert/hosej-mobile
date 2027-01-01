// node --test src/lib/photobooth-state.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  countIn,
  isNewFeature,
  lateLabel,
  needsYou,
  nextCamera,
  photosInOrder,
  startedLabel,
} from "./photobooth-state.ts";

const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute);
const photobooth = {
  startedAt: at(29, 14, 20).toISOString(),
  closesAt: at(30, 14, 20).toISOString(),
  sentBy: ["ben", "gone"],
};

test("needs you while it is open and yours is missing", () => {
  const soon = at(29, 15).getTime();
  assert.equal(needsYou(photobooth, "mia", soon), true);
  assert.equal(needsYou(photobooth, "ben", soon), false);
  assert.equal(needsYou(photobooth, "mia", at(30, 14, 20).getTime()), false);
});

test("counts only who is in the group today", () => {
  assert.equal(countIn(photobooth, [{ user: "mia" }, { user: "ben" }]), 1);
});

test("late starts at one hour", () => {
  const late = (hour: number, minute: number) =>
    lateLabel(at(29, hour, minute).toISOString(), photobooth.startedAt);
  assert.equal(late(14, 21), null);
  assert.equal(late(15, 19), null);
  assert.equal(late(15, 20), "1 hour late");
  assert.equal(late(18, 40), "4 hours late");
});

test("says when it was", () => {
  const label = (now: Date) => startedLabel(photobooth.startedAt, now);
  assert.equal(label(at(29, 23)), "Today 14:20");
  assert.equal(label(at(30, 0, 5)), "Yesterday 14:20");
  assert.equal(label(at(31, 9)), "Tue 14:20");
  assert.equal(label(new Date(2027, 0, 5, 9)), "Dec 29 14:20");
  assert.equal(label(new Date(2028, 0, 5, 9)), "Dec 29, 2026 14:20");
  assert.equal(startedLabel(at(29, 9, 5).toISOString(), at(29, 10)), "Today 09:05");
});

test("yours comes first, the others stay in order", () => {
  const photos = ["ben", "lea", "mia", "tom"].map((userId) => ({ userId }));
  assert.deepEqual(
    photosInOrder(photos, "mia").map(({ userId }) => userId),
    ["mia", "ben", "lea", "tom"]
  );
});

test("takes the other camera second, whichever goes first", () => {
  const none = { back: null, front: null };
  assert.equal(nextCamera(none, "back"), "back");
  assert.equal(nextCamera({ ...none, back: "a.jpg" }, "back"), "front");
  assert.equal(nextCamera(none, "front"), "front");
  assert.equal(nextCamera({ ...none, front: "b.jpg" }, "front"), "back");
});

test("is new until the snow is gone", () => {
  assert.equal(isNewFeature(new Date(2027, 0, 6, 23, 59).getTime()), true);
  assert.equal(isNewFeature(new Date(2027, 0, 7).getTime()), false);
});
