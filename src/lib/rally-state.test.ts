// node --test src/lib/rally-state.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { textLines } from "./question-state.ts";
import {
  collecting,
  deriveSubmissionWindow,
  firstRally,
  resultOf,
  sentLine,
  stageOf,
  taskSize,
  votingOrder,
} from "./rally-state.ts";

const DAY = 24 * 60 * 60 * 1000;
const now = Date.parse("2026-01-10T12:00:00Z");
const at = (days: number) => new Date(now + days * DAY).toISOString();

/** Photos by these people, each with the people who voted for it. */
const photos = (votes: Record<string, string[]>) =>
  Object.entries(votes).map(([userId, voters]) => ({
    _id: `photo-${userId}`,
    userId,
    label: userId === "me" ? "You" : userId,
    votes: voters.map((user) => ({ user })),
  }));
const rally = (status: string, votes: Record<string, string[]> = {}, days = 3.5) => ({
  _id: `${status}-${Object.keys(votes).join()}`,
  status,
  submissions: photos(votes),
  startTime: at(-2),
  submissionEnd: at(days),
});

// What the page shows

test("while photos come in", () => {
  assert.equal(stageOf(rally("submission", { Ada: [] }), "me"), "collecting");
  assert.equal(stageOf(rally("submission", { Ada: [], me: [] }), "me"), "sent");
});

test("while people vote, also for those who sent no photo", () => {
  assert.equal(stageOf(rally("voting", { Ada: [], me: [] }), "me"), "voting");
  assert.equal(stageOf(rally("voting", { Ada: ["Bo"], Bo: [] }), "me"), "voting");
});

test("results once you have voted, and for everybody at the end", () => {
  assert.equal(stageOf(rally("voting", { Ada: ["me"], me: [] }), "me"), "results");
  assert.equal(stageOf(rally("results", { Ada: [], me: [] }), "me"), "results");
});

test("nothing to vote for", () => {
  assert.equal(stageOf(rally("voting", { me: ["Ada"] }), "me"), "sent");
  assert.equal(stageOf(rally("voting"), "me"), "results");
});

test("several Rallies: opens the one that needs you", () => {
  const sent = rally("submission", { me: [] });
  const open = rally("submission", { Ada: [] });
  const vote = rally("voting", { Ada: [], me: [] });
  const voted = rally("voting", { Ada: ["me"] });
  const done = rally("results", { Ada: ["me"] });
  assert.equal(firstRally([sent, voted, done, open, vote], "me"), vote);
  assert.equal(firstRally([sent, voted, done, open], "me"), open);
  assert.equal(firstRally([sent, voted, done], "me"), done);
  assert.equal(firstRally([sent, voted], "me"), voted);
  assert.equal(firstRally([], "me"), undefined);
});

// Time

test("days are rough, and it never counts down", () => {
  const left = (days: number) => deriveSubmissionWindow(rally("submission", {}, days), now);
  assert.equal(left(6.9), "About 6 days left");
  assert.equal(left(1.5), "About 1 day left");
  assert.equal(left(0.9), "Closing soon");
  // The server closes it once a day, so it can be over and still open.
  assert.equal(left(-0.5), "Closing soon");
  assert.equal(deriveSubmissionWindow({ submissionEnd: null }, now), null);
});

test("how many photos are in", () => {
  const words = (votes: Record<string, string[]>) => collecting(rally("submission", votes), now);
  assert.deepEqual(words({}), {
    count: "No photos yet",
    line: "About 3 days left. You’ll see all photos once voting starts.",
  });
  assert.deepEqual(words({ Ada: [] }), {
    count: "1 photo is in",
    line: "About 3 days left. You’ll see all photos once voting starts.",
  });
  assert.deepEqual(words({ Ada: [], Bo: [] }), {
    count: "2 photos are in",
    line: "About 3 days left. You’ll see them once voting starts.",
  });
});

test("your photo is in", () => {
  assert.equal(
    sentLine(rally("submission", { Ada: [], me: [] }), now),
    "2 photos so far, about 3 days left. Voting starts after that."
  );
  assert.equal(
    sentLine(rally("submission", { me: [] }, 0.5), now),
    "1 photo so far, closing soon. Voting starts after that."
  );
  assert.equal(
    sentLine(rally("voting", { me: [] }), now),
    "Nobody else sent one. The others can vote for it now."
  );
});

// Voting

test("the order gives nothing away, and yours is last", () => {
  const byVotes = photos({ Cy: ["Ada", "Bo"], me: ["Cy"], Ada: ["Di"], Bo: [] });
  assert.deepEqual(
    votingOrder(byVotes, "me").map(({ userId }) => userId),
    ["Ada", "Bo", "Cy", "me"]
  );
});

// Results

const members = ["me", "Ada", "Bo", "Cy", "Di"].map((user) => ({ user }));
const result = (votes: Record<string, string[]>, finished = true, task = "Your breakfast") => {
  const { headline, line, winners, rows } = resultOf(photos(votes), {
    task,
    finished,
    userId: "me",
    members,
  });
  const short = (list: typeof rows) => list.map(({ label, votes }) => `${label} ${votes}`);
  return { headline, line, winners: short(winners), rows: short(rows) };
};

test("a winner", () => {
  assert.deepEqual(result({ Ada: ["me", "Bo", "Cy"], Bo: ["Ada"], me: [] }), {
    headline: "Ada wins",
    line: "Your breakfast, 3 of 4 votes",
    winners: ["Ada 3 votes"],
    rows: ["Bo 1 vote", "You 0 votes"],
  });
});

test("while others still vote", () => {
  const { headline, line } = result({ Ada: ["me", "Bo"], Bo: ["Ada"], me: [] }, false);
  assert.equal(headline, "Ada is ahead");
  assert.equal(line, "Your breakfast, 3 of 5 have voted");
});

test("your own photo wins", () => {
  const votes = { Ada: ["me"], me: ["Ada", "Bo"], Bo: [] };
  assert.equal(result(votes).headline, "You win");
  assert.equal(result(votes, false).headline, "You’re ahead");
});

test("the most votes come first, whatever the server's order", () => {
  assert.deepEqual(result({ Bo: [], Cy: ["Bo"], Ada: ["me", "Cy"] }).rows, ["Cy 1 vote", "Bo 0 votes"]);
});

test("a tie of two, of three, and of all", () => {
  const two = result({ Ada: ["me"], Bo: ["Ada"], me: [] });
  assert.equal(two.headline, "It’s a tie");
  assert.equal(two.line, "Your breakfast, 1 vote each");
  assert.deepEqual(two.winners, ["Ada 1 vote", "Bo 1 vote"]);
  assert.deepEqual(two.rows, ["You 0 votes"]);

  const all = result({ Ada: ["me", "Di"], Bo: ["Ada", "Cy"], me: ["Bo", "Eve"] });
  assert.equal(all.line, "Your breakfast, 2 votes each");
  assert.deepEqual(all.winners, ["Ada 2 votes", "Bo 2 votes", "You 2 votes"]);
  assert.deepEqual(all.rows, []);

  assert.equal(result({ Ada: ["me"], Bo: ["Ada"], me: [] }, false).line, "Your breakfast, 2 of 5 have voted");
});

test("nobody voted", () => {
  const none = { Ada: [], Bo: [], me: [] };
  assert.deepEqual(result(none), {
    headline: "Nobody voted",
    line: "Your breakfast, 3 photos",
    winners: [],
    rows: ["Ada 0 votes", "Bo 0 votes", "You 0 votes"],
  });
  assert.equal(result(none, false).headline, "No votes yet");
});

test("fewer than three photos: just the list", () => {
  const two = result({ Ada: ["me", "Cy"], me: ["Ada"] });
  assert.equal(two.headline, "Ada wins");
  assert.deepEqual(two.winners, []);
  assert.deepEqual(two.rows, ["Ada 2 votes", "You 1 vote"]);
  assert.equal(result({ Ada: ["me"], me: ["Ada"] }).headline, "It’s a tie");
  assert.equal(result({ Ada: ["me"] }).line, "Your breakfast, 1 vote");
});

test("no photos came in", () => {
  assert.deepEqual(result({}), {
    headline: "No photos came in",
    line: "Your breakfast",
    winners: [],
    rows: [],
  });
});

test("who left the group doesn't count as someone who can vote", () => {
  assert.equal(
    result({ Ada: ["me", "Gone"], Bo: [], me: [] }, false).line,
    "Your breakfast, 1 of 5 has voted"
  );
});

test("without the group there is no total", () => {
  const { line } = resultOf(photos({ Ada: ["me", "Bo"] }), {
    task: "Your breakfast",
    finished: false,
    userId: "me",
  });
  assert.equal(line, "Your breakfast, 2 have voted");
});

test("a task that ends like a sentence gets no comma", () => {
  assert.equal(result({ Ada: ["me", "Bo"], me: [] }, true, "Your breakfast! ").line, "Your breakfast! 2 of 2 votes");
});

test("the share of the votes", () => {
  const { rows } = resultOf(photos({ Ada: ["me", "Bo"], Bo: ["Ada"] }), {
    task: "",
    finished: true,
    userId: "me",
    members,
  });
  assert.deepEqual(rows.map(({ percent }) => percent), [67, 33]);
});

// Long tasks

test("the longer the task, the smaller it is", () => {
  const size = (task: string) => taskSize((px) => textLines(task, px, 302));
  assert.equal(size("Show your desk"), 60);
  assert.equal(size("The best thing you saw on your way home"), 48);
  assert.equal(size("Take a photo of something that you have owned for more than ten years"), 34);
  assert.equal(size("Something old. ".repeat(20)), 28);
  // One word that would break in the middle.
  assert.equal(size("Lieblingsfrühstück"), 34);
});
