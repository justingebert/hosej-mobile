// node --test src/lib/invite.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { alreadyInText, inviteCode, joinErrorText } from "./invite.ts";

test("a whole link, with or without anything around it", () => {
  for (const text of [
    "https://www.hosej.app/join/Ab3dEf9h",
    "  https://www.hosej.app/join/Ab3dEf9h/  ",
    "www.hosej.app/join/Ab3dEf9h?utm=chat#top",
    "hosejmobile://join/Ab3dEf9h",
    "Join my group on HoseJ!\nhttps://www.hosej.app/join/Ab3dEf9h.",
  ]) {
    assert.equal(inviteCode(text), "Ab3dEf9h", text);
  }
});

test("just the code", () => {
  assert.equal(inviteCode("Ab3dEf9h"), "Ab3dEf9h");
  assert.equal(inviteCode(" Ab3dEf9h\n"), "Ab3dEf9h");
});

test("anything else is no invite", () => {
  for (const text of ["", "https://www.hosej.app", "hello there", "../users", "https://www.hosej.app/join/"]) {
    assert.equal(inviteCode(text), null, text);
  }
});

test("why joining failed", () => {
  assert.equal(joinErrorText(404, "Invite not found"), "This invite link doesn’t work anymore. Ask for a new one.");
  assert.equal(joinErrorText(429, "Too many requests"), "Too many requests");
  assert.equal(joinErrorText(500, "Oops"), "Check your connection and try again.");
  assert.equal(joinErrorText(undefined, "Network request failed"), "Check your connection and try again.");
});

test("how many are in", () => {
  assert.equal(alreadyInText(1), "1 person is already in");
  assert.equal(alreadyInText(7), "7 people are already in");
});
