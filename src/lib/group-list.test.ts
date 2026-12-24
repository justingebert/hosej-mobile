// node --test src/lib/group-list.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { groupCards } from "./group-list.ts";

const NAMES = ["Me", "Ada", "Bo", "Cy", "Di", "Ed", "Flo"];
const person = (name: string) => ({ user: name.toLowerCase(), name });
const group = (_id: string, names = NAMES) => ({ _id, name: `Group ${_id}`, members: names.map(person) });
const cards = (groups: ReturnType<typeof group>[], news?: Record<string, number>) =>
  groupCards(groups, news, "me");

test("groups with something new come first, otherwise the server's order stays", () => {
  const result = cards([group("a"), group("b"), group("c"), group("d")], { a: 0, b: 1, d: 4 });
  assert.deepEqual(
    result.map(({ id, news }) => [id, news]),
    [
      ["b", 1],
      ["d", 4],
      ["a", 0],
      ["c", 0],
    ]
  );
});

test("a failed count means nothing new", () => {
  assert.deepEqual(
    cards([group("a"), group("b")]).map(({ id, news }) => [id, news]),
    [
      ["a", 0],
      ["b", 0],
    ]
  );
});

test("five faces on a card with something new, three on the others, never your own", () => {
  const [fresh, quiet] = cards([group("a"), group("b")], { a: 2 });
  assert.deepEqual(fresh.faces.map(({ id }) => id), ["ada", "bo", "cy", "di", "ed"]);
  assert.deepEqual(quiet.faces.map(({ id }) => id), ["ada", "bo", "cy"]);
});

test("one group fills the page and has room for five faces", () => {
  assert.equal(cards([group("a")])[0].faces.length, 5);
});

test("alone in a group you see yourself", () => {
  assert.deepEqual(cards([group("a", ["Me"])])[0].faces.map(({ id }) => id), ["me"]);
});

test("read out", () => {
  assert.equal(cards([group("a")], { a: 4 })[0].label, "Group a, 4 new, 7 people");
  assert.equal(cards([group("a", ["Me"])])[0].label, "Group a, 1 person");
});
