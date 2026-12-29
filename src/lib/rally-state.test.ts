// node --test src/lib/rally-state.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dayString,
  deriveSubmissionWindow,
  firstRally,
  nextRallyDay,
  nextRallyLine,
  photosLine,
  resultOf,
  stageOf,
  timeLeftShare,
  tomorrow,
  votesByPhoto,
  votingOrder,
  votingStarts,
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
  assert.equal(stageOf(rally("completed", { Ada: [], me: [] }), "me"), "results");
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
  assert.equal(left(3), "3 days left");
  assert.equal(left(2.9), "3 days left");
  assert.equal(left(1.5), "2 days left");
  assert.equal(left(0.9), "Last day");
  // The server needs up to an hour, so it can be over and still open.
  assert.equal(left(-0.03), "Last day");
  assert.equal(deriveSubmissionWindow({ submissionEnd: null }, now), null);
});

test("when voting starts", () => {
  const starts = (days: number) => votingStarts(rally("submission", {}, days), now);
  assert.equal(starts(1.5), "Voting starts in 2 days.");
  assert.equal(starts(0.5), "Voting starts tomorrow.");
  assert.equal(votingStarts({ submissionEnd: null }, now), null);
});

test("when the next one comes, by the calendar", () => {
  const evening = new Date(2026, 11, 24, 23, 0).getTime();
  const day = (date: Date) => nextRallyDay(date.toISOString(), evening);
  assert.equal(day(new Date(2026, 11, 25, 5)), "tomorrow");
  assert.equal(day(new Date(2026, 11, 28, 5)), "in 4 days");
  assert.equal(day(new Date(2026, 11, 24, 5)), "today");

  const startsAt = new Date(2026, 11, 28, 5).toISOString();
  assert.equal(nextRallyLine({ startsAt }, evening), "Next one in 4 days");
  assert.equal(nextRallyLine({ startsAt: null }, evening), "Start the next one");
  assert.equal(nextRallyLine(null, evening), "Write a task");
});

test("a start day is the day on the phone, also late at night", () => {
  assert.equal(dayString(new Date(2026, 11, 24, 0, 5)), "2026-12-24");
  assert.equal(dayString(new Date(2026, 11, 24, 23, 55)), "2026-12-24");
  assert.equal(dayString(tomorrow(new Date(2026, 11, 31, 23, 55).getTime())), "2027-01-01");
});

test("the bar gets shorter, and never disappears", () => {
  const share = (days: number) => timeLeftShare(rally("submission", {}, days), now);
  assert.equal(share(2), 0.5);
  assert.equal(share(-0.5), 0.02);
  assert.equal(timeLeftShare({ startTime: at(1), submissionEnd: at(3) }, now), 1);
  assert.equal(timeLeftShare({ startTime: null, submissionEnd: null }, now), null);
});

test("how many photos are in", () => {
  assert.deepEqual([0, 1, 2].map(photosLine), ["No photos yet", "1 photo in", "2 photos in"]);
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

const result = (votes: Record<string, string[]>, finished = true) => {
  const { headline, line, winners, rows } = resultOf(photos(votes), {
    finished,
    userId: "me",
  });
  const short = (list: typeof rows) => list.map(({ label, votes }) => `${label} ${votes}`);
  return { headline, line, winners: short(winners), rows: short(rows) };
};

test("a winner", () => {
  assert.deepEqual(result({ Ada: ["me", "Bo", "Cy"], Bo: ["Ada"], me: [] }), {
    headline: "Ada wins",
    line: "4 people voted",
    winners: ["Ada 3 votes"],
    rows: ["Bo 1 vote", "You 0 votes"],
  });
});

test("while others still vote", () => {
  const { headline, line } = result({ Ada: ["me", "Bo"], Bo: ["Ada"], me: [] }, false);
  assert.equal(headline, "Ada is ahead");
  assert.equal(line, "3 people voted");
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
  assert.equal(two.line, "2 people voted");
  assert.deepEqual(two.winners, ["Ada 1 vote", "Bo 1 vote"]);
  assert.deepEqual(two.rows, ["You 0 votes"]);

  const all = result({ Ada: ["me", "Di"], Bo: ["Ada", "Cy"], me: ["Bo", "Eve"] });
  assert.deepEqual(all.winners, ["Ada 2 votes", "Bo 2 votes", "You 2 votes"]);
  assert.deepEqual(all.rows, []);
});

test("nobody voted", () => {
  const none = { Ada: [], Bo: [], me: [] };
  assert.deepEqual(result(none), {
    headline: "Nobody voted",
    line: "3 photos",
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
  assert.equal(result({ Ada: ["me"] }).line, "1 person voted");
});

test("no photos came in", () => {
  assert.deepEqual(result({}), {
    headline: "No photos came in",
    line: "",
    winners: [],
    rows: [],
  });
});

test("the share of the votes", () => {
  const { rows } = resultOf(photos({ Ada: ["me", "Bo"], Bo: ["Ada"] }), {
    task: "",
    finished: true,
    userId: "me",
  });
  assert.deepEqual(rows.map(({ percent }) => percent), [67, 33]);
});

test("who voted for what", () => {
  const joinedAt = at(-100);
  const members = [
    { user: "Ada", name: "Ada", joinedAt },
    { user: "me", name: "Mia", joinedAt },
    { user: "Bo", name: "Bo", joinedAt },
  ];
  // Di left but sent a photo, Eve left without one.
  const votes = { Ada: ["me", "Eve"], me: ["Bo", "Ada", "Di"], Di: [] };
  const sent = photos(votes).map((photo) => ({
    ...photo,
    username: photo.userId,
    imageUrl: `https://example.com/${photo._id}`,
  }));

  assert.deepEqual(
    votesByPhoto(sent, members, "me").map(({ label, votes, users }) => [
      label,
      votes,
      users.map(({ username }) => username),
    ]),
    [
      ["You", "3 votes", ["Bo", "Ada", "Di"]],
      ["Ada", "2 votes", ["Mia", "Someone who left"]],
      ["Di", "0 votes", []],
    ]
  );
});
