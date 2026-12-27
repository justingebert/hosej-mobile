// node --test src/lib/question-state.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addedLine,
  answersByPerson,
  barsOf,
  barSize,
  choicesOf,
  layoutOf,
  NEW_ANSWER,
  pairingRows,
  personByName,
  personOf,
  picksOf,
  ratingOf,
  textLines,
  topPick,
  turnout,
  valuesFor,
  votedLine,
  voteOf,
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

test("big bars only when both answers fit next to their share", () => {
  assert.equal(barSize("two", ["Deal", "No deal"], PAGE), "two");
  assert.equal(barSize("two", ["Deal", "Rather never eat anything cooked again"], PAGE), "long");
  assert.equal(barSize("short", ["Deal"], PAGE), "short");
  assert.equal(barSize("many", ["Deal"], PAGE), "many");
  assert.equal(barSize("people", ["Ada"], PAGE), "long");
});

// Voting

const vote = (
  question: Parameters<typeof voteOf>[0],
  draft: Parameters<typeof voteOf>[1],
  myName = "Me"
) => voteOf(question, draft, myName);

test("one answer: the button says which", () => {
  const question = custom(["Deal", LONG]);
  assert.deepEqual(vote(question, undefined), { label: "Pick an answer", response: null });
  assert.deepEqual(vote(question, ["Deal"]), { label: "Vote for Deal", response: ["Deal"] });
  assert.deepEqual(vote(question, [LONG]), { label: "Vote", response: [LONG] });
});

test("an answer that is no longer there does not count", () => {
  assert.equal(vote(custom(["Deal", "No deal"]), ["Gone"]).response, null);
});

test("several answers", () => {
  const question = custom(["A", "B", "C"], true);
  assert.deepEqual(vote(question, []), { label: "Pick an answer", response: null });
  assert.equal(vote(question, ["A"]).label, "Vote for 1 answer");
  assert.deepEqual(vote(question, ["C", "A"]), {
    label: "Vote for 2 answers",
    response: ["C", "A"],
  });
});

const open = (options: string[], multiSelect = false) => ({
  ...custom(options, multiSelect),
  canAddOptions: true,
});

test("a typed answer is picked and sent like the others", () => {
  const question = open(["Tea", "Milk"]);
  assert.deepEqual(voteOf(question, [NEW_ANSWER], "Me", " Juice "), {
    label: "Vote for Juice",
    response: ["Juice"],
    newOption: "Juice",
  });
  assert.deepEqual(voteOf(question, ["Tea"], "Me", "Juice"), {
    label: "Vote for Tea",
    response: ["Tea"],
  });
  assert.deepEqual(voteOf(open(["Tea", "Milk"], true), ["Tea", NEW_ANSWER], "Me", "Juice"), {
    label: "Vote for 2 answers",
    response: ["Tea", "Juice"],
    newOption: "Juice",
  });
});

test("an empty field picks nothing", () => {
  assert.deepEqual(voteOf(open(["Tea", "Milk"]), [NEW_ANSWER], "Me", "  "), {
    label: "Pick an answer",
    response: null,
  });
  assert.deepEqual(picksOf(open(["Tea", "Milk"], true), ["Tea", NEW_ANSWER], ""), ["Tea"]);
});

test("typing an answer that is already there picks that one", () => {
  const question = open(["Tea ", "Milk"], true);
  assert.deepEqual(picksOf(question, [NEW_ANSWER], " tEA "), ["Tea"]);
  assert.deepEqual(voteOf(question, ["Tea", NEW_ANSWER], "Me", "tea"), {
    label: "Vote for 1 answer",
    response: ["Tea"],
  });
});

test("where nothing can be added the text does not count", () => {
  assert.deepEqual(picksOf(custom(["Tea", "Milk"]), [NEW_ANSWER], "Juice"), []);
  assert.deepEqual(picksOf(custom(["Tea", "Milk"]), [NEW_ANSWER], "Tea"), []);
});

test("people", () => {
  const one = { questionType: "users", multiSelect: false, options: ["Me ", "Ada"] };
  assert.equal(vote(one, undefined).label, "Pick someone");
  assert.equal(vote(one, ["Ada"]).label, "Vote for Ada");
  assert.equal(vote(one, ["Me"]).label, "Vote for yourself");
  assert.equal(vote({ ...one, multiSelect: true }, ["Me"]).label, "Vote for 1 person");
  assert.equal(vote({ ...one, multiSelect: true }, ["Me", "Ada"]).label, "Vote for 2 people");
});

test("rating, text and pictures", () => {
  const kind = (questionType: string, options: unknown[] = []) => ({
    questionType,
    multiSelect: false,
    options,
  });
  const numbers = Array.from({ length: 10 }, (_, index) => String(index + 1));
  assert.deepEqual(vote(kind("rating", numbers), undefined), {
    label: "Pick a number",
    response: null,
  });
  assert.deepEqual(vote(kind("rating", numbers), ["3"]), { label: "Vote 3", response: ["3"] });

  assert.deepEqual(vote(kind("text"), ["  \n"]), { label: "Send answer", response: null });
  assert.deepEqual(vote(kind("text"), [" Hi "]), { label: "Send answer", response: ["Hi"] });

  const pictures = kind("image", [{ key: "g/1", url: "u" }]);
  assert.equal(vote(pictures, undefined).label, "Pick a picture");
  assert.deepEqual(vote(pictures, ["g/1"]), {
    label: "Vote for this picture",
    response: ["g/1"],
  });
});

const pairing = (
  mode: "exclusive" | "open",
  keys: string[],
  values: string[],
  keySource = "members"
) => ({ questionType: "pairing", multiSelect: false, pairing: { mode, keys, values, keySource } });

test("pairing counts down until everyone has one", () => {
  const question = pairing("open", ["Ada", "Bo ", "Cy"], ["X", "Y"]);
  assert.deepEqual(vote(question, undefined), { label: "3 people left", response: null });
  assert.deepEqual(vote(question, { Ada: "X", "Bo ": "X" }), {
    label: "1 person left",
    response: null,
  });
  const all = { Ada: "X", "Bo ": "X", Cy: "Y" };
  assert.deepEqual(vote(question, all), { label: "Vote", response: all });
  assert.equal(vote(pairing("open", ["Tea", "Milk"], ["X", "Y"], "custom"), {}).label, "2 left");
});

test("two people with the same name share one row", () => {
  const question = pairing("open", ["Ben", "Mia", "Ben"], ["X", "Y"]);
  assert.equal(vote(question, { Ben: "X" }).label, "1 person left");
  assert.deepEqual(vote(question, { Ben: "X", Mia: "Y" }).response, { Ben: "X", Mia: "Y" });
  assert.deepEqual(pairingRows([{ key: "Ben" }, { key: "Mia" }, { key: "Ben" }]), [
    { key: "Ben" },
    { key: "Mia" },
  ]);
});

test("pairing with fewer matches than people is done when they are used up", () => {
  const question = pairing("exclusive", ["Ada", "Bo", "Cy"], ["X", "Y"]);
  assert.equal(vote(question, { Ada: "X" }).label, "1 person left");
  assert.deepEqual(vote(question, { Ada: "X", Cy: "Y" }).response, { Ada: "X", Cy: "Y" });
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

test("rating: average, your number and one column per number", () => {
  const rating = ratingOf([result("1", "a", "b"), result("3", "me"), result("10", "c")], "me");
  assert.equal(rating.average, "3.8");
  assert.equal(rating.mine, 3);
  assert.equal(rating.columns.length, 10);
  assert.deepEqual(rating.columns[0], { number: 1, percent: 50, height: 1, mine: false });
  assert.deepEqual(rating.columns[2], { number: 3, percent: 25, height: 0.5, mine: true });
  assert.deepEqual(rating.columns[3], { number: 4, percent: 0, height: 0, mine: false });
  assert.equal(ratingOf([result("4", "a")], "me").average, "4");
  assert.equal(ratingOf([result("4", "a")], "me").mine, null);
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

test("who voted and who hasn't, you first", () => {
  const open = turnout([user("bo"), user("left"), user("bo")], members, "me", { active: true });
  assert.deepEqual(open.voted.map(({ label }) => label), ["bo", "left"]);
  assert.deepEqual(open.missing.map(({ label }) => label), ["You", "ada"]);
  assert.equal(open.certain, true);
  const all = turnout([user("ada"), user("me")], members, "me", { active: true });
  assert.deepEqual(all.voted.map(({ label }) => label), ["You", "ada"]);
});

test("old question: people who joined later are not missing", () => {
  const old = turnout([user("ada")], members, "me", { active: false, usedAt: "2025-06-01" });
  assert.deepEqual([old.missing.length, old.certain], [0, false]);
  const recent = turnout([user("ada")], members, "me", { active: false, usedAt: "2026-06-01" });
  assert.deepEqual([recent.missing.length, recent.certain], [2, true]);
});

test("how many voted", () => {
  assert.equal(votedLine(9, 1, true), "9 of 10 voted");
  assert.equal(votedLine(10, 0, true), "10 of 10 voted");
  assert.equal(votedLine(9, 0, false), "9 voted");
  assert.equal(votedLine(0, 3, true), "Nobody voted");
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
