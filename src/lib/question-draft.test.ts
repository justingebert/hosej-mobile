// node --test src/lib/question-draft.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  EMPTY_DRAFT,
  isReady,
  missingChoices,
  questionInput,
  withoutItem,
  type QuestionDraft,
} from "./question-draft.ts";

const PEOPLE = ["Ada", "Bo", "Cy"];
const draft = (changes: Partial<QuestionDraft>): QuestionDraft => ({
  ...EMPTY_DRAFT,
  question: "Who?",
  ...changes,
});
const ready = (changes: Partial<QuestionDraft>, people: string[] | undefined = PEOPLE) =>
  isReady(draft(changes), people);

test("the empty form can't be sent", () => {
  assert.equal(isReady(EMPTY_DRAFT, PEOPLE), false);
  assert.equal(EMPTY_DRAFT.kind, "custom");
  assert.equal(EMPTY_DRAFT.answers.length, 2);
});

test("every kind needs a question", () => {
  for (const kind of ["users", "rating", "text"] as const) {
    assert.equal(ready({ kind }), true);
    assert.equal(ready({ kind, question: "  \n" }), false);
  }
  assert.equal(ready({ answers: ["A", "B"], question: "" }), false);
});

test("Custom needs two different answers", () => {
  assert.equal(ready({ answers: ["A", ""] }), false);
  assert.equal(ready({ answers: ["A", " a "] }), false);
  assert.equal(ready({ answers: ["", "A", " ", "B"] }), true);
});

test("Pairing needs two different choices", () => {
  assert.equal(ready({ kind: "pairing", choices: ["A", "a"] }), false);
  assert.equal(ready({ kind: "pairing", choices: ["A", "B"] }), true);
});

test("Pairing with everyone waits for the group", () => {
  const changes = { kind: "pairing", choices: ["A", "B"] } as const;
  assert.equal(isReady(draft({ ...changes, choices: ["A", "B"] }), undefined), false);
  assert.equal(isReady(draft({ ...changes, choices: ["A", "B"], everyone: false, things: ["X", "Y"] }), undefined), true);
});

test("Pairing with own things needs two different ones", () => {
  const changes = { kind: "pairing", everyone: false } as const;
  assert.equal(ready({ ...changes, choices: ["A", "B"], things: ["X", "x"] }), false);
  assert.equal(ready({ ...changes, choices: ["A", "B"], things: ["X", "Y"] }), true);
});

test("without repeating there has to be a choice for everyone", () => {
  const once = { kind: "pairing", repeat: false } as const;
  assert.equal(missingChoices(draft({ ...once, choices: ["A", "B"] }), PEOPLE), 1);
  assert.equal(ready({ ...once, choices: ["A", "B"] }), false);
  assert.equal(missingChoices(draft({ ...once, choices: ["A", "B", "C"] }), PEOPLE), 0);
  assert.equal(ready({ ...once, choices: ["A", "B", "C"] }), true);
  assert.equal(missingChoices(draft({ ...once, repeat: true, choices: ["A"] }), PEOPLE), 0);
});

test("others can add answers from three on, until the writer decides", () => {
  const allows = (changes: Partial<QuestionDraft>) =>
    questionInput(draft(changes), PEOPLE).allowNewOptions;
  assert.equal(allows({ answers: ["A", "B"] }), false);
  assert.equal(allows({ answers: ["A", "B", "", " b "] }), false);
  assert.equal(allows({ answers: ["A", "B", "C"] }), true);
  assert.equal(allows({ answers: ["A", "B"], othersCanAdd: true }), true);
  assert.equal(allows({ answers: ["A", "B", "C"], othersCanAdd: false }), false);
  assert.equal(allows({ kind: "users", othersCanAdd: true }), undefined);
});

test("only what belongs to the kind is sent", () => {
  const full = { answers: [" A ", "", "B", "b"], several: true, choices: ["C", "D"] };
  assert.deepEqual(questionInput(draft({ ...full, question: " Who? " }), PEOPLE), {
    questionType: "custom",
    question: "Who?",
    multiSelect: true,
    options: ["A", "B"],
    allowNewOptions: false,
    pairing: undefined,
  });
  assert.deepEqual(questionInput(draft({ ...full, kind: "text" }), PEOPLE), {
    questionType: "text",
    question: "Who?",
    multiSelect: false,
    options: [],
    allowNewOptions: undefined,
    pairing: undefined,
  });
  assert.equal(questionInput(draft({ ...full, kind: "users" }), PEOPLE).multiSelect, true);
  assert.deepEqual(questionInput(draft({ ...full, kind: "pairing" }), PEOPLE).pairing, {
    keySource: "members",
    mode: "open",
    keys: PEOPLE,
    values: ["C", "D"],
  });
  assert.deepEqual(
    questionInput(
      draft({ ...full, kind: "pairing", everyone: false, things: ["X", "Y "], repeat: false }),
      PEOPLE
    ).pairing,
    { keySource: "custom", mode: "exclusive", keys: ["X", "Y"], values: ["C", "D"] }
  );
});

test("removing an answer keeps two fields", () => {
  assert.deepEqual(withoutItem(["A", "B", "C"], 1), ["A", "C"]);
  assert.deepEqual(withoutItem(["A", "B"], 0), ["B", ""]);
});
