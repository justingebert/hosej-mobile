// node --test src/lib/jukebox-state.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  firstToOpen,
  inOrder,
  nextJukebox,
  openingDay,
  songLinks,
  songLists,
} from "./jukebox-state.ts";

let count = 0;
/** `mine`: my rating. The server also calls my own song rated. */
const song = (by: string | null, ratings: number[] = [], mine?: number) => ({
  _id: `s${count++}`,
  submittedBy: by ? { _id: by, username: by } : null,
  ratings: [
    ...ratings.map((rating, index) => ({
      userId: { _id: `p${index}`, username: `p${index}` },
      rating,
    })),
    ...(mine === undefined ? [] : [{ userId: me, rating: mine }]),
  ],
  userHasRated: by === "me" || mine !== undefined,
});
const me = { _id: "me", username: "Me" };
const ids = (songs: { _id: string }[]) => songs.map(({ _id }) => _id);

// The two lists

test("songs of others are to rate until you have, your own never is", () => {
  const open = song("ada", [90]);
  const done = song("bo", [40], 60);
  const own = song("me", [70]);
  const { toRate, rated } = songLists([open, done, own], {}, me);
  assert.deepEqual(ids(toRate), [open._id]);
  assert.deepEqual(ids(rated), [own._id, done._id]);
});

test("the score is the average, as a whole number", () => {
  const { rated } = songLists([song("ada", [80, 81], 85), song("bo", [], 1)], {}, me);
  assert.deepEqual(rated.map(({ score }) => score), [82, 1]);
  assert.equal(songLists([song("me", [84, 85])], {}, me).rated[0].score, 85);
});

test("best first, unrated last, and equal scores stay as they came", () => {
  const unrated = song("me");
  const low = song("ada", [], 20);
  const first = song("bo", [70], 70);
  const second = song("cy", [60], 80);
  const best = song("dee", [], 99);
  const { rated } = songLists([unrated, low, first, second, best], {}, me);
  assert.deepEqual(ids(rated), [best._id, first._id, second._id, low._id, unrated._id]);
  assert.equal(rated.at(-1)?.score, null);
});

test("the exact average decides, not the rounded one", () => {
  const lower = song("ada", [70], 71);
  const higher = song("bo", [71], 71);
  assert.deepEqual(ids(songLists([lower, higher], {}, me).rated), [higher._id, lower._id]);
});

test("a rating that was just sent counts before the songs are loaded again", () => {
  const open = song("ada", [90, 50]);
  const { toRate, rated } = songLists([open], { [open._id]: 70 }, me);
  assert.equal(toRate.length, 0);
  assert.equal(rated[0].score, 70);
  assert.deepEqual(rated[0].ratings.map(({ rating }) => rating), [90, 70, 50]);

  const loaded = song("ada", [90, 50], 70);
  assert.equal(songLists([loaded], { [loaded._id]: 70 }, me).rated[0].ratings.length, 3);
});

test("the songs to rate don't tell who is ahead", () => {
  const first = song("ada", [10]);
  const second = song("bo", [90]);
  assert.deepEqual(ids(songLists([second, first], {}, me).toRate), [first._id, second._id]);
});

test("a song whose account is gone can still be rated", () => {
  assert.equal(songLists([song(null)], {}, me).toRate.length, 1);
});

// Several Jukeboxes

const jukebox = (id: string, createdAt: string, userHasSubmitted: boolean, toRate = 0) => ({
  _id: id,
  createdAt,
  userHasSubmitted,
  songs: Array.from({ length: toRate }, () => ({ userHasRated: false })),
});

test("in the order of the group's settings: the server creates them one by one", () => {
  const list = [
    jukebox("second", "2026-12-01T04:00:01.000Z", true),
    jukebox("first", "2026-12-01T04:00:00.000Z", true),
  ];
  assert.deepEqual(ids(inOrder(list)), ["first", "second"]);
  assert.deepEqual(ids(list), ["second", "first"]);
});

test("opens on the one that needs you, as Home says it", () => {
  const done = jukebox("done", "", true);
  const rate = jukebox("rate", "", true, 2);
  const add = jukebox("add", "", false, 3);
  assert.equal(firstToOpen([done, rate, add])?._id, "add");
  assert.equal(firstToOpen([done, rate])?._id, "rate");
  assert.equal(firstToOpen([done])?._id, "done");
  assert.equal(firstToOpen([]), undefined);
});

// The next one

const next = (days: number[], now: string) =>
  nextJukebox(days, new Date(now))?.toISOString().slice(0, 10);

test("the next of the group's days", () => {
  assert.equal(next([1, 15], "2026-06-10T12:00:00Z"), "2026-06-15");
  assert.equal(next([15, 1], "2026-06-20T12:00:00Z"), "2026-07-01");
});

test("on such a day it is today until the server has opened it", () => {
  assert.equal(next([10], "2026-06-10T03:59:00Z"), "2026-06-10");
  // It can take the server up to an hour.
  assert.equal(next([10], "2026-06-10T04:30:00Z"), "2026-06-10");
  assert.equal(next([10], "2026-06-10T05:00:00Z"), "2026-07-10");
});

test("0 is the last day of the month, whatever its length", () => {
  assert.equal(next([0], "2026-04-10T12:00:00Z"), "2026-04-30");
  assert.equal(next([0], "2026-04-30T12:00:00Z"), "2026-05-31");
  assert.equal(next([0], "2026-02-10T12:00:00Z"), "2026-02-28");
  assert.equal(next([0], "2028-02-10T12:00:00Z"), "2028-02-29");
  assert.equal(next([0, 28], "2028-02-28T12:00:00Z"), "2028-02-29");
});

test("into the next year", () => {
  assert.equal(next([1], "2026-12-24T12:00:00Z"), "2027-01-01");
  assert.equal(next([0], "2026-12-31T12:00:00Z"), "2027-01-31");
});

test("no days, no next one", () => {
  assert.equal(nextJukebox([], new Date("2026-06-10T12:00:00Z")), null);
});

test("how the day is said", () => {
  assert.equal(openingDay(new Date(2027, 0, 1, 5), new Date(2026, 11, 24, 12)), "on January 1");
  assert.equal(openingDay(new Date(2027, 0, 1, 5), new Date(2027, 0, 1, 1)), "today");
});

// Links

test("a link opens the song itself where its address is known, and a search elsewhere", () => {
  const song = { title: "Haus am See", artist: "Peter Fox" };
  const search = "Haus%20am%20See%20Peter%20Fox";
  const appleMusicUrl = "https://music.apple.com/de/album/haus-am-see/1?i=2";

  const fromSpotify = songLinks({ ...song, spotifyTrackId: "abc" });
  assert.equal(fromSpotify.Spotify, "https://open.spotify.com/track/abc");
  assert.equal(fromSpotify["Apple Music"], `https://music.apple.com/de/search?term=${search}`);

  const fromApple = songLinks({ ...song, appleMusicUrl });
  assert.equal(fromApple.Spotify, `https://open.spotify.com/search/${search}`);
  assert.equal(fromApple["Apple Music"], appleMusicUrl);
});
