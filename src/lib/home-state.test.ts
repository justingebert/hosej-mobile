// node --test src/lib/home-state.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { coversOf, jukeboxLine, questionCard, rallyLine } from "./home-state.ts";

const NAMES = ["Me", "Ada", "Bo", "Cy", "Di", "Ed", "Flo", "Gus", "Hal", "Ivy"];
const members = NAMES.map((name) => ({ user: name.toLowerCase(), name }));
const ids = members.map((member) => member.user);
const others = ids.slice(1);

/** A question answered by these people. */
const question = (...users: string[]) => ({
  userHasVoted: users.includes("me"),
  answers: users.map((user) => ({ user })),
});
const card = (questions: ReturnType<typeof question>[], group = members) =>
  questionCard(questions, group, "me");

// Main card

test("no active question", () => {
  assert.deepEqual(card([]), {
    tone: "plain",
    headline: "No more questions :(",
    line: "",
    action: "start",
    answered: [],
    ring: null,
  });
});

test("one question, not answered", () => {
  assert.deepEqual(card([question(...others.slice(0, 6))]), {
    tone: "active",
    headline: "Today’s question",
    line: "",
    action: "answer",
    answered: ["ada", "bo", "cy", "di", "ed", "flo"],
    ring: { done: 6, total: 10 },
  });
});

test("several questions, none answered: a face shows from the first answer on", () => {
  const state = card([question("ada", "bo", "cy"), question("ada", "bo")]);
  assert.equal(state.tone, "active");
  assert.equal(state.headline, "2 new questions");
  assert.equal(state.line, "");
  assert.equal(state.action, "answer");
  assert.deepEqual(state.answered, ["ada", "bo", "cy"]);
  assert.deepEqual(state.ring, { done: 5, total: 20 });
});

test("several questions, some answered by you", () => {
  const state = card([question("me", "ada"), question("ada")]);
  assert.equal(state.tone, "active");
  assert.equal(state.headline, "1 more question");
  assert.equal(state.line, "");
  assert.equal(state.action, "answer");
  assert.deepEqual(state.answered, ["me", "ada"]);
  assert.equal(card([question("me"), question(), question()]).headline, "2 more questions");
});

test("all answered by you", () => {
  const state = card([question("me", ...others.slice(0, 6))]);
  assert.equal(state.tone, "plain");
  assert.equal(state.headline, "You’ve answered");
  assert.equal(state.line, "Waiting for Gus, Hal and Ivy");
  assert.equal(state.action, "results");
  assert.equal(state.answered[0], "me");
  assert.equal(state.answered.length, 7);
});

test("all answered by you, someone else only some", () => {
  const state = card([question(...ids), question("me", ...others.slice(1))]);
  assert.equal(state.line, "Waiting for Ada");
  assert.deepEqual(state.answered, ids);
});

test("everyone answered everything", () => {
  const state = card([question(...ids)]);
  assert.equal(state.tone, "plain");
  assert.equal(state.headline, "Everyone answered");
  assert.equal(state.line, "");
  assert.equal(state.action, "results");
  assert.deepEqual(state.ring, { done: 10, total: 10 });
});

test("nobody yet", () => {
  assert.equal(card([question()]).line, "");
  assert.deepEqual(card([question()]).answered, []);
});

test("missing people: one, two, three, more than three", () => {
  const waiting = (missing: number) =>
    card([question(...ids.slice(0, ids.length - missing))]).line;
  assert.equal(waiting(1), "Waiting for Ivy");
  assert.equal(waiting(2), "Waiting for Hal and Ivy");
  assert.equal(waiting(3), "Waiting for Gus, Hal and Ivy");
  assert.equal(waiting(4), "Waiting for Flo, Gus and 2 others");
  assert.equal(waiting(6), "Waiting for Di, Ed and 4 others");
});

test("people who left the group don't count", () => {
  const state = card([question("ada", "gone", "gone-too")]);
  assert.deepEqual(state.answered, ["ada"]);
  assert.deepEqual(state.ring, { done: 1, total: 10 });
});

test("alone in the group", () => {
  const alone = members.slice(0, 1);
  assert.equal(card([question("me")], alone).headline, "Everyone answered");
});

// Rally

const FINISHED = "2026-01-02T00:00:00.000Z";
const photo = (userId: string, ...voters: string[]) => ({
  userId,
  votes: voters.map((user) => ({ user })),
});
const rally = (status: string, ...submissions: ReturnType<typeof photo>[]) => ({
  status,
  submissions,
  updatedAt: FINISHED,
});
const line = (rallies: ReturnType<typeof rally>[], seen: string | null = null) =>
  rallyLine(rallies, "me", seen, "Next one in 4 days");

test("each Rally state", () => {
  assert.deepEqual(line([]), { text: "Next one in 4 days", todo: false });
  assert.deepEqual(line([rally("submission", photo("ada"))]), {
    text: "Add your photo",
    todo: true,
  });
  assert.deepEqual(line([rally("submission", photo("me"))]), {
    text: "Your photo is in",
    todo: false,
  });
  assert.deepEqual(line([rally("voting", photo("ada"), photo("me"))]), {
    text: "Vote for a photo",
    todo: true,
  });
  assert.deepEqual(line([rally("voting", photo("ada", "me"))]), {
    text: "You’ve voted",
    todo: false,
  });
});

test("the winner is bold until the Rally was opened, then it is about the next one", () => {
  const done = [rally("results", photo("ada", "bo"))];
  assert.deepEqual(line(done), { text: "See who won", todo: true });
  assert.equal(line(done, "2026-01-01T00:00:00.000Z").todo, true);
  const after = { text: "Next one in 4 days", todo: false };
  assert.deepEqual(line(done, "2026-01-03T00:00:00.000Z"), after);
  assert.deepEqual(line([rally("results")], "2026-01-03T00:00:00.000Z"), after);
});

test("a Rally without photos has no winner, finished or not", () => {
  const none = { text: "No photos came in", todo: false };
  assert.deepEqual(line([rally("voting")]), none);
  assert.deepEqual(line([rally("results")]), none);
});

test("nothing to vote for when the only photo is your own", () => {
  assert.deepEqual(line([rally("voting", photo("me"))]), {
    text: "Your photo is in",
    todo: false,
  });
});

test("several Rallies: the one that needs you decides", () => {
  const sent = rally("submission", photo("me"));
  const voted = rally("voting", photo("ada", "me"));
  const voting = rally("voting", photo("ada"));
  const collecting = rally("submission", photo("ada"));
  const done = rally("results", photo("ada", "bo"));
  assert.equal(line([sent, voting]).text, "Vote for a photo");
  assert.equal(line([collecting, voting]).text, "Vote for a photo");
  assert.equal(line([voted, collecting]).text, "Add your photo");
  assert.equal(line([voted, done]).text, "See who won");
  assert.equal(line([sent, voted]).text, "You’ve voted");
});

// Jukebox

const song = (by: string, userHasRated: boolean) => ({ submittedBy: { _id: by }, userHasRated });
const jukebox = (userHasSubmitted: boolean, ...songs: ReturnType<typeof song>[]) => ({
  userHasSubmitted,
  songs,
});

test("each Jukebox state", () => {
  const mine = song("me", true);
  assert.deepEqual(jukeboxLine([], "me"), { text: "Nothing running", todo: false });
  assert.deepEqual(jukeboxLine([jukebox(false, song("ada", false))], "me"), {
    text: "Add your song",
    todo: true,
  });
  assert.deepEqual(
    jukeboxLine([jukebox(true, mine, song("ada", false), song("bo", false), song("cy", true))], "me"),
    { text: "Rate 2 songs", todo: true }
  );
  assert.equal(jukeboxLine([jukebox(true, mine, song("ada", false))], "me").text, "Rate 1 song");
  assert.deepEqual(jukeboxLine([jukebox(true, mine, song("ada", true))], "me"), {
    text: "All songs rated",
    todo: false,
  });
  assert.deepEqual(jukeboxLine([jukebox(true, mine)], "me"), {
    text: "Your song is in",
    todo: false,
  });
});

test("several Jukeboxes: the one that needs you decides", () => {
  const rated = jukebox(true, song("me", true), song("ada", true));
  const toRate = jukebox(true, song("me", true), song("ada", false));
  const toAdd = jukebox(false);
  assert.equal(jukeboxLine([rated, toRate], "me").text, "Rate 1 song");
  assert.equal(jukeboxLine([rated, toRate, toAdd], "me").text, "Add your song");
  assert.equal(jukeboxLine([jukebox(true, song("me", true)), rated], "me").text, "All songs rated");
});

test("none running: says when the next one opens", () => {
  const now = new Date(2026, 11, 28, 9);
  const text = (opening: Date | null) => jukeboxLine([], "me", opening, now).text;
  assert.equal(text(new Date(2027, 0, 1, 5)), "Next one Jan 1");
  assert.equal(text(new Date(2026, 11, 28, 11)), "Next one today");
  assert.equal(text(null), "Nothing running");
});

test("covers show once your song is in, and don't tell who is ahead", () => {
  const songs = [
    { _id: "3", coverImageUrl: "c" },
    { _id: "1", coverImageUrl: "a" },
    { _id: "2", coverImageUrl: "" },
  ];
  assert.deepEqual(coversOf({ userHasSubmitted: true, songs }), ["a", "c"]);
  assert.deepEqual(coversOf({ userHasSubmitted: false, songs }), []);
  assert.deepEqual(coversOf(undefined), []);
});
