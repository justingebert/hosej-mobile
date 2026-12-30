import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { clearTokens, getAccessToken, getRefreshToken, setTokens, setUnauthorizedHandler } from "../auth/session.ts";
import { requests, server, type Request } from "../../test/native.ts";
import { apiFetch } from "./client.ts";
import { ApiError } from "./errors.ts";

const REFRESH = "/api/auth/mobile/refresh";
const json = (status: number, body: object = {}) => Response.json(body, { status });
const newTokens = () => json(200, { accessToken: "new", refreshToken: "refresh" });
const tokenOf = ({ headers }: Request) => headers.Authorization?.replace("Bearer ", "");
const refreshes = () => requests.filter(({ path }) => path === REFRESH).length;

/** Takes only the token "new", as the server does once "old" has run out. */
const onlyNew = (refresh: () => Response | Promise<Response>) => (request: Request) => {
  if (request.path === REFRESH) return refresh();
  return tokenOf(request) === "new" ? json(200, { ok: true }) : json(401);
};

let signedOut = 0;
beforeEach(async () => {
  await clearTokens();
  await setTokens("old", "refresh");
  signedOut = 0;
  setUnauthorizedHandler(() => signedOut++);
});

test("a request says who asks and which version of the app it is", async () => {
  server(() => json(200, { ok: true }));

  assert.deepEqual(await apiFetch("/api/groups"), { ok: true });
  assert.equal(tokenOf(requests[0]), "old");
  assert.equal(requests[0].headers["x-hosej-client"], "platform=ios&date=2026-12-30&update=update-1");
});

test("a token that ran out is renewed, and the request sent again", async () => {
  server(onlyNew(newTokens));

  assert.deepEqual(await apiFetch("/api/groups"), { ok: true });
  assert.deepEqual(requests.map(({ path }) => path), ["/api/groups", REFRESH, "/api/groups"]);
  assert.deepEqual(requests[1].body, { refreshToken: "refresh" });
  assert.equal(getAccessToken(), "new");
  assert.equal(signedOut, 0);
});

test("many requests at once renew the token only once", async () => {
  server(onlyNew(newTokens));

  await Promise.all(["/a", "/b", "/c"].map((path) => apiFetch(path)));
  assert.equal(refreshes(), 1);
});

for (const status of [400, 401, 403]) {
  test(`signs out when the server refuses the sign-in (${status})`, async () => {
    server(onlyNew(() => json(status)));

    await assert.rejects(apiFetch("/api/groups"), { status: 401 });
    assert.equal(getRefreshToken(), null);
    assert.equal(signedOut, 1);
  });
}

const problems = {
  "the server is broken": () => json(500),
  "there are too many requests": () => json(429),
  "there is no connection": () => Promise.reject(new TypeError("Network request failed")),
};
for (const [name, refresh] of Object.entries(problems)) {
  test(`stays signed in when ${name}`, async () => {
    server(onlyNew(refresh));

    await assert.rejects(apiFetch("/api/groups"), ApiError);
    assert.equal(getRefreshToken(), "refresh");
    assert.equal(signedOut, 0);
  });
}

test("signs out when the new token is refused too", async () => {
  server(({ path }) => (path === REFRESH ? newTokens() : json(401)));

  await assert.rejects(apiFetch("/api/groups"), { status: 401 });
  assert.equal(refreshes(), 1);
  assert.equal(getRefreshToken(), null);
  assert.equal(signedOut, 1);
});

test("signing out while the token is renewed stays signed out", async () => {
  server(
    onlyNew(async () => {
      await clearTokens();
      return newTokens();
    })
  );

  await assert.rejects(apiFetch("/api/groups"), { status: 401 });
  assert.equal(getAccessToken(), null);
  assert.equal(getRefreshToken(), null);
  assert.equal(signedOut, 0);
});

test("the server's own message reaches the screen", async () => {
  server(() => json(409, { message: "You have already voted" }));

  await assert.rejects(apiFetch("/api/vote"), { status: 409, message: "You have already voted" });
});
