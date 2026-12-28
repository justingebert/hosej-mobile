// node --test src/lib/question-state.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addedLine,
  answersByPerson,
  averageOf,
  barsOf,
  choicesOf,
  highestFirst,
  layoutOf,
  NEW_ANSWER,
  pairingRows,
  personByName,
  personOf,
  picksOf,
  textLines,
  topPick,
  valuesFor,
  voteOf,
  votersOf,
  votesLine,
} from "./question-state.ts";

const PAGE = { width: 350, fontScale: 1 };
const LONG = "You can fly. But only one meter above the ground and slower than you walk.";

const custom = (options: string[], multiSelect = false) => ({
  questionType: "custom",
  multiSelect,
  options,
});
const user = (id: string, username = id) => ({ userId: id, username });
const result = (option: string, ...ids: string[]) => ({
  option,
  count: ids.length,
  users: ids.map((id) => user(id)),
});

// Choices

test("answers lose spaces around them, empty ones and doubles", () => {
  assert.deepEqual(
    choicesOf({ options: ["Ada ", "Bo", "", "Bo "] }).map(({ value }) => value),
    ["Ada", "Bo"]
  );
  assert.deepEqual(choicesOf({}), []);
});

test("very old people questions store objects with a name", () => {
  assert.deepEqual(choicesOf({ options: [{ name: "Ada" }] }), [{ value: "Ada", label: "Ada" }]);
});

test("pictures are voted for by key and called by number", () => {
  assert.deepEqual(choicesOf({ options: [{ key: "g/1", url: "http://x/g/1?s=1" }] }), [
    { value: "g/1", label: "Picture 1", imageUrl: "http://x/g/1?s=1" },
  ]);
});

// Layout

test("two short answers get two big cards", () => {
  assert.equal(layoutOf(custom(["Deal", "No deal"]), PAGE), "two");
  assert.equal(layoutOf(custom(["Rather never sleep", "Rather never eat again"]), PAGE), "two");
});

test("two answers with more than three lines or a word too wide are long", () => {
  assert.equal(layoutOf(custom(["Deal", LONG]), PAGE), "long");
  assert.equal(layoutOf(custom(["Yes", "Geschwindigkeitsbegrenzung"]), PAGE), "long");
});

test("up to six answers of one line each are short", () => {
  const six = ["One", "Two", "Three", "Four", "Five", "Falls asleep on your shoulder"];
  assert.equal(layoutOf(custom(six), PAGE), "short");
  assert.equal(layoutOf(custom([...six, "Seven"]), PAGE), "long");
  assert.equal(layoutOf(custom(["One", "Two", LONG]), PAGE), "long");
  assert.equal(layoutOf(custom(["Only one"]), PAGE), "short");
});

test("large text moves on to the next layout", () => {
  const large = { width: 350, fontScale: 2 };
  assert.equal(layoutOf(custom(["One", "Two", "Falls asleep on your shoulder"]), large), "long");
});

test("the field for a missing answer takes the place of one more", () => {
  const withField = (options: string[]) => layoutOf(custom(options), PAGE, true);
  assert.equal(withField(["Deal", "No deal"]), "short");
  assert.equal(withField(["Deal", LONG]), "long");
  assert.equal(withField(["One", "Two", "Three", "Four", "Five"]), "short");
  assert.equal(withField(["One", "Two", "Three", "Four", "Five", "Six"]), "long");
});

test("pick several is always compact, also with two answers", () => {
  assert.equal(layoutOf(custom(["Deal", "No deal"], true), PAGE), "many");
});

test("the other kinds have their own layout", () => {
  const kind = (questionType: string) =>
    layoutOf({ questionType, multiSelect: true, options: [] }, PAGE);
  assert.deepEqual(["users", "rating", "text", "pairing", "image"].map(kind), [
    "people",
    "rating",
    "text",
    "pairing",
    "pictures",
  ]);
});

test("lines of text", () => {
  assert.equal(textLines("Deal", 40, 300), 1);
  assert.equal(textLines("", 40, 300), 1);
  assert.equal(textLines("Geschwindigkeitsbegrenzung", 40, 300), Infinity);
  assert.equal(textLines("Geschwindigkeits-begrenzung", 40, 350), 2);
  assert.ok(textLines(LONG, 17, 314) >= 2);
});

// Voting

test("one answer", () => {
  const question = custom(["Deal", LONG]);
  assert.deepEqual(voteOf(question, undefined), { response: null });
  assert.deepEqual(voteOf(question, ["Deal"]), { response: ["Deal"] });
});

test("an answer that is no longer there does not count", () => {
  assert.equal(voteOf(custom(["Deal", "No deal"]), ["Gone"]).response, null);
});

test("several answers", () => {
  const question = custom(["A", "B", "C"], true);
  assert.equal(voteOf(question, []).response, null);
  assert.deepEqual(voteOf(question, ["C", "A"]).response, ["C", "A"]);
});

const open = (options: string[], multiSelect = false) => ({
  ...custom(options, multiSelect),
  canAddOptions: true,
});

test("a typed answer is picked and sent like the others", () => {
  const question = open(["Tea", "Milk"]);
  assert.deepEqual(voteOf(question, [NEW_ANSWER], " Juice "), {
    response: ["Juice"],
    newOption: "Juice",
  });
  assert.deepEqual(voteOf(question, ["Tea"], "Juice"), { response: ["Tea"] });
  assert.deepEqual(voteOf(open(["Tea", "Milk"], true), ["Tea", NEW_ANSWER], "Juice"), {
    response: ["Tea", "Juice"],
    newOption: "Juice",
  });
});

test("an empty field picks nothing", () => {
  assert.equal(voteOf(open(["Tea", "Milk"]), [NEW_ANSWER], "  ").response, null);
  assert.deepEqual(picksOf(open(["Tea", "Milk"], true), ["Tea", NEW_ANSWER], ""), ["Tea"]);
});

test("typing an answer that is already there picks that one", () => {
  const question = open(["Tea ", "Milk"], true);
  assert.deepEqual(picksOf(question, [NEW_ANSWER], " tEA "), ["Tea"]);
  assert.deepEqual(voteOf(question, ["Tea", NEW_ANSWER], "tea"), { response: ["Tea"] });
});

test("where nothing can be added the text does not count", () => {
  assert.deepEqual(picksOf(custom(["Tea", "Milk"]), [NEW_ANSWER], "Juice"), []);
  assert.deepEqual(picksOf(custom(["Tea", "Milk"]), [NEW_ANSWER], "Tea"), []);
});

test("people, rating, text and pictures", () => {
  const kind = (questionType: string, options: unknown[] = []) => ({
    questionType,
    multiSelect: false,
    options,
  });
  assert.deepEqual(voteOf(kind("users", ["Me ", "Ada"]), ["Me"]).response, ["Me"]);
  assert.deepEqual(voteOf(kind("rating", ["1", "2", "3"]), ["3"]).response, ["3"]);
  assert.deepEqual(voteOf(kind("image", [{ key: "g/1", url: "u" }]), ["g/1"]).response, ["g/1"]);
  assert.equal(voteOf(kind("text"), ["  \n"]).response, null);
  assert.deepEqual(voteOf(kind("text"), [" Hi "]).response, ["Hi"]);
});

const pairing = (
  mode: "exclusive" | "open",
  keys: string[],
  values: string[],
  keySource = "members"
) => ({ questionType: "pairing", multiSelect: false, pairing: { mode, keys, values, keySource } });

test("pairing is done when everyone has one", () => {
  const question = pairing("open", ["Ada", "Bo ", "Cy"], ["X", "Y"]);
  assert.equal(voteOf(question, undefined).response, null);
  assert.equal(voteOf(question, { Ada: "X", "Bo ": "X" }).response, null);
  const all = { Ada: "X", "Bo ": "X", Cy: "Y" };
  assert.deepEqual(voteOf(question, all).response, all);
});

test("two people with the same name share one row", () => {
  const question = pairing("open", ["Ben", "Mia", "Ben"], ["X", "Y"]);
  assert.equal(voteOf(question, { Ben: "X" }).response, null);
  assert.deepEqual(voteOf(question, { Ben: "X", Mia: "Y" }).response, { Ben: "X", Mia: "Y" });
  assert.deepEqual(pairingRows([{ key: "Ben" }, { key: "Mia" }, { key: "Ben" }]), [
    { key: "Ben" },
    { key: "Mia" },
  ]);
});

test("pairing with fewer matches than people is done when they are used up", () => {
  const question = pairing("exclusive", ["Ada", "Bo", "Cy"], ["X", "Y"]);
  assert.equal(voteOf(question, { Ada: "X" }).response, null);
  assert.deepEqual(voteOf(question, { Ada: "X", Cy: "Y" }).response, { Ada: "X", Cy: "Y" });
});

test("the sheet shows what is left, or everything when matches can repeat", () => {
  const keys = ["Ada", "Bo"];
  const values = ["X", "Y", "Y", "Z"];
  assert.deepEqual(valuesFor(pairing("exclusive", keys, values), { Ada: "X" }, "Bo"), ["Y", "Z"]);
  assert.deepEqual(valuesFor(pairing("exclusive", keys, values), { Ada: "X" }, "Ada"), [
    "X",
    "Y",
    "Z",
  ]);
  assert.deepEqual(valuesFor(pairing("open", keys, values), { Ada: "X" }, "Bo"), ["X", "Y", "Z"]);
});

// Results

const bars = (
  options: string[],
  results: ReturnType<typeof result>[],
  totalVotes: number,
  multiSelect = false
) => barsOf(choicesOf({ options }), { results, totalVotes, multiSelect }, "me");

test("bars are sorted by votes, then in the order of the question", () => {
  const list = bars(["A", "B", "C"], [result("C", "x"), result("A", "y"), result("B", "me", "z")], 4);
  assert.deepEqual(
    list.map(({ label, percent, leading, mine }) => [label, percent, leading, mine]),
    [
      ["B", 50, true, true],
      ["A", 25, false, false],
      ["C", 25, false, false],
    ]
  );
});

test("in a tie all leading answers lead", () => {
  const list = bars(["A", "B", "C"], [result("A", "x"), result("B", "y")], 2);
  assert.deepEqual(list.map(({ leading }) => leading), [true, true]);
});

test("two answers always add up to 100", () => {
  const seven = ["a", "b", "c", "d", "e", "f", "g"];
  const list = bars(["A", "B"], [result("A", ...seven), result("B", "h")], 8);
  assert.deepEqual(list.map(({ percent }) => percent), [88, 12]);
});

test("with several picks the shares are of the people, not of the picks", () => {
  const list = bars(["A", "B"], [result("A", "x", "y"), result("B", "x")], 2, true);
  assert.deepEqual(list.map(({ percent }) => percent), [100, 50]);
});

test("nobody voted: no bars", () => {
  assert.deepEqual(bars(["A", "B"], [], 0), []);
});

test("votes find their answer despite spaces, and stay when the answer is gone", () => {
  const list = bars(["Ada "], [result("Ada", "x"), result("Old one", "y")], 2);
  assert.deepEqual(list.map(({ label }) => label), ["Ada", "Old one"]);
});

test("a picture's votes come with a signed link", () => {
  const choices = choicesOf({ options: [{ key: "g/a b", url: "one" }, { key: "g/2", url: "two" }] });
  const list = barsOf(
    choices,
    { results: [result("http://x/bucket/g/a%20b?sign=1", "x")], totalVotes: 1, multiSelect: false },
    "me"
  );
  assert.deepEqual([list[0].value, list[0].label], ["g/a b", "Picture 1"]);
});

test("rating: the average, and the highest number first", () => {
  const results = [result("1", "a", "b"), result("3", "me"), result("10", "c")];
  assert.equal(averageOf(results), "3.8");
  assert.equal(averageOf([result("4", "a")]), "4");
  assert.deepEqual(
    highestFirst(bars(["1", "3", "10"], results, 4)).map(({ value }) => value),
    ["10", "3", "1"]
  );
});

test("pairing: top pick, and how many share the first place", () => {
  const count = (value: string, n: number) => ({ value, count: n });
  assert.deepEqual(topPick([count("X", 3), count("Y", 1)], 4), { detail: "X", percent: 75 });
  assert.deepEqual(topPick([count("X", 2), count("Y", 2)], 4), {
    detail: "X and 1 more",
    percent: 50,
  });
  assert.equal(topPick([], 0), null);
});

// People

const members = ["me", "ada", "bo"].map((id) => ({
  user: id,
  name: `${id} `,
  joinedAt: "2026-01-01",
}));

test("people are called by name, you are You", () => {
  assert.deepEqual(personOf(user("me", "me"), members, "me"), {
    id: "me",
    name: "me",
    label: "You",
    avatarUrl: undefined,
  });
  assert.equal(personOf(user("ada", "old name"), members, "me").label, "ada");
  assert.equal(personOf(user("left", "Lou"), members, "me").label, "Lou");
});

test("deleted accounts have no name and no colour", () => {
  for (const gone of [user("x", "Lou (deleted)"), user("unknown", "Unknown")]) {
    const person = personOf(gone, members, "me");
    assert.deepEqual([person.id, person.label], [null, "Deleted user"]);
  }
});

test("a name that is an answer finds its person", () => {
  const people = members.map(({ user: id, name }) => personOf(user(id, name), members, "me"));
  assert.equal(personByName("me", people).label, "You");
  assert.equal(personByName(" ada", people).id, "ada");
  assert.deepEqual(personByName("Lou", people), { id: "Lou", name: "Lou", label: "Lou" });
  assert.equal(personByName("Lou (deleted)", people).label, "Deleted user");
});

test("who added an answer", () => {
  const people = [user("me"), user("ada"), user("left", "Lou"), user("x", "Bo (deleted)")].map(
    (one) => personOf(one, members, "me")
  );
  const line = (id: string) =>
    addedLine("Juice", { addedOptions: [{ user: id, option: "Juice" }] }, people, "me");
  assert.equal(line("me"), "Added by you");
  assert.equal(line("ada"), "Added by ada");
  assert.equal(line("left"), "Added by Lou");
  assert.equal(line("x"), "Added by Deleted user");
  assert.equal(line("nobody knows"), "Added by Deleted user");
  assert.equal(addedLine("Tea", { addedOptions: [{ user: "ada", option: "Juice" }] }, people, "me"), null);
  assert.equal(addedLine("Tea", {}, people, "me"), null);
});

test("everyone who voted, once, you first", () => {
  const names = (...ids: string[]) =>
    votersOf(ids.map((id) => user(id)), members, "me").map(({ label }) => label);
  assert.deepEqual(names("bo", "left", "bo"), ["bo", "left"]);
  assert.deepEqual(names("ada", "me"), ["You", "ada"]);
});

test("how many votes", () => {
  assert.equal(votesLine(9), "9 votes");
  assert.equal(votesLine(1), "1 vote");
  assert.equal(votesLine(0), "Nobody voted");
});

test("by person: everyone once, with all their answers", () => {
  const list = bars(["A", "B"], [result("A", "ada", "me"), result("B", "ada")], 2, true);
  const rows = answersByPerson(list, members, "me");
  assert.deepEqual(
    rows.map(({ person, answers }) => [person.label, answers.map(({ label }) => label)]),
    [
      ["You", ["A"]],
      ["ada", ["A", "B"]],
    ]
  );
});

test("by person: accounts without an id stay apart", () => {
  const list = bars(["A", "B"], [result("A", "unknown"), result("B", "unknown")], 2);
  assert.equal(answersByPerson(list, members, "me").length, 2);
});
