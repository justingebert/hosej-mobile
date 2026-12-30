import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { saved } from "../../test/native.ts";
import { clearTokens, getAccessToken, getDeviceId, getRefreshToken, loadTokens, setDeviceId, setTokens } from "./session.ts";

beforeEach(async () => {
  saved.clear();
  await loadTokens();
});

test("only the long-lived token is saved on the phone", async () => {
  await setTokens("access", "refresh");

  assert.equal(getAccessToken(), "access");
  assert.deepEqual([...saved.values()], ["refresh"]);
});

test("after a restart the sign-in is still there", async () => {
  await setTokens("access", "refresh");
  await setDeviceId("device");
  await loadTokens();

  assert.equal(getAccessToken(), null);
  assert.equal(getRefreshToken(), "refresh");
  assert.equal(getDeviceId(), "device");
});

test("losing the sign-in keeps the device ID, which can sign in again", async () => {
  await setTokens("access", "refresh");
  await setDeviceId("device");
  await clearTokens();
  await loadTokens();

  assert.equal(getRefreshToken(), null);
  assert.equal(getDeviceId(), "device");
});
