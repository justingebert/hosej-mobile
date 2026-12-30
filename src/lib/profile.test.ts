// node --test src/lib/profile.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanName, notificationsLabel, oldAccountProblem, savedId } from "./profile.ts";

const all = { questionNew: true, jukeboxNew: true, rallyNew: true, photoboothNew: true, chatMessage: true };
const none = { questionNew: false, jukeboxNew: false, rallyNew: false, photoboothNew: false, chatMessage: false };

test("the row says how many kinds of notifications are on", () => {
  assert.equal(notificationsLabel(all, true), "All on");
  assert.equal(notificationsLabel({ ...all, chatMessage: false }, true), "4 of 5 on");
  assert.equal(notificationsLabel(none, true), "Off");
});

test("nothing is on while the phone doesn't let any through", () => {
  assert.equal(notificationsLabel(all, false), "Off");
});

test("a name has 1 to 50 characters, without space around it", () => {
  assert.equal(cleanName("  Alex "), "Alex");
  assert.equal(cleanName("   "), null);
  assert.equal(cleanName("a".repeat(50)), "a".repeat(50));
  assert.equal(cleanName("a".repeat(51)), null);
});

test("the server's stand-in for people without a name is not a name", () => {
  assert.equal(cleanName("New user"), null);
});

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

test("finds the ID in what was pasted", () => {
  assert.equal(savedId(ID), ID);
  assert.equal(savedId(` ${ID}\n`), ID);
  assert.equal(savedId(`HoseJ: ${ID.toUpperCase()}.`), ID);
});

test("anything else is no ID", () => {
  assert.equal(savedId(""), null);
  assert.equal(savedId("0f8fad5b"), null);
  assert.equal(savedId(ID.slice(1)), null);
});

test("says why an old account doesn't open", () => {
  assert.match(oldAccountProblem(404, "No account found for this device"), /no account with this ID/);
  assert.equal(oldAccountProblem(429, "Slow down"), "Slow down");
  assert.equal(oldAccountProblem(0, "x"), "Check your connection and try again.");
  assert.equal(oldAccountProblem(500, "x"), "Check your connection and try again.");
  assert.equal(oldAccountProblem(undefined, "x"), "Check your connection and try again.");
});
