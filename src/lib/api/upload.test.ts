import assert from "node:assert/strict";
import { test } from "node:test";
import { requests, server } from "../../test/native.ts";
import { uploadImage } from "./upload.ts";

const photo = { uri: "file:///photo.jpg", mimeType: "image/jpeg", fileName: "photo.jpg" };
const target = { groupId: "g", entity: "rally", entityId: "r", userId: "u" };
const signed = { url: "https://storage.test", fields: { key: "g/rally/r/1", Policy: "p" } };

test("the photo goes to the storage, without our token, and its key comes back", async () => {
  server(({ path }) => (path === signed.url ? new Response(null, { status: 204 }) : Response.json(signed)));

  assert.equal(await uploadImage(photo, target), "g/rally/r/1");
  assert.deepEqual(requests.map(({ path }) => path), ["/api/uploadimage", signed.url]);
  assert.equal(requests[1].headers, undefined);
  // The storage refuses the form when the file isn't last.
  assert.deepEqual([...(requests[1].body as FormData).keys()], ["key", "Policy", "file"]);
});

test("a photo the storage refuses is an error", async () => {
  server(({ path }) => (path === signed.url ? new Response(null, { status: 403 }) : Response.json(signed)));

  await assert.rejects(uploadImage(photo, target), /403/);
});
