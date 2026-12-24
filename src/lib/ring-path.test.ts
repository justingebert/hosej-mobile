// node --test src/lib/ring-path.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { ringPaths } from "./ring-path.ts";

/** Every number in a path is a real number inside the ring's square. */
function assertDrawable(paths: string[], size = 232) {
  for (const path of paths) {
    assert.doesNotMatch(path, /NaN|Infinity/);
    for (const [, x, y] of path.matchAll(/(-?[\d.]+) (-?[\d.]+)(?=[A-Z]|$)/g)) {
      assert.ok(Number(x) >= -0.01 && Number(x) <= size + 0.01, `${x} in ${path}`);
      assert.ok(Number(y) >= -0.01 && Number(y) <= size + 0.01, `${y} in ${path}`);
    }
  }
}

test("one closed piece per value", () => {
  const paths = ringPaths([31, 24, 18, 12, 9, 5]);
  assert.equal(paths.length, 6);
  assert.ok(paths.every((path) => path.startsWith("M") && path.endsWith("Z")));
  assertDrawable(paths);
});

test("starts at the top and goes clockwise", () => {
  const [first, second] = ringPaths([1, 1]);
  const startOf = (path: string) => path.match(/^M([\d.]+) ([\d.]+)/)!.slice(1).map(Number);
  const [x, y] = startOf(first);
  assert.ok(x > 116 && x < 130 && y < 2, `${x} ${y}`);
  assert.ok(startOf(second)[1] > 230);
});

test("a single value is a ring without a gap", () => {
  const [path] = ringPaths([7]);
  assertDrawable([path]);
  assert.equal(path.match(/A116 116/g)?.length, 2);
  assert.equal(path.match(/A82 82/g)?.length, 2);
});

test("a tiny piece next to a huge one still shows", () => {
  const paths = ringPaths([1000, 1, 1]);
  assertDrawable(paths);
  assert.ok(paths.every((path) => path.includes("A116 116") && path.includes("A82 82")));
});

test("nothing to draw", () => assert.deepEqual(ringPaths([]), []));
