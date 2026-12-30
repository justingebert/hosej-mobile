import assert from "node:assert/strict";
import { test } from "node:test";
import { currentFlight, endFlight, flyPoints, subscribeToFlight } from "./points.ts";

test("the end of an older flight leaves the newer one alone", () => {
  flyPoints(1, { x: 10, y: 20 });
  const first = currentFlight()!;
  flyPoints(3, null);
  const second = currentFlight()!;

  endFlight(first.id);
  assert.deepEqual(currentFlight(), second);
  endFlight(second.id);
  assert.equal(currentFlight(), null);
});

test("the same points twice are two flights", () => {
  let calls = 0;
  const stop = subscribeToFlight(() => (calls += 1));
  flyPoints(1, null);
  const { id } = currentFlight()!;
  flyPoints(1, null);
  stop();
  flyPoints(1, null);

  assert.notEqual(currentFlight()!.id, id);
  assert.equal(calls, 2);
});
