// node --test src/lib/notification-text.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { newQuestionText } from "./notification-text.ts";

test("the text for a new question, with the name of the group in it", () => {
  assert.deepEqual(newQuestionText("en", "default", "Friends"), {
    title: "Friends dropped new questions ✍️",
    body: "Today's votes are waiting. Don't be the last one.",
  });
  assert.equal(newQuestionText("de", "default", "Friends").title, "Friends hat neue Fragen ✍️");
});

test("language and mood each change it", () => {
  const texts = (["en", "de"] as const).flatMap((language) =>
    (["default", "chaos"] as const).map((style) => newQuestionText(language, style, "Friends").title)
  );
  assert.equal(new Set(texts).size, 4);
});
