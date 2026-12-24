// Draws a ring out of separate round pieces, as SVG paths.
// Tests: node --test src/lib/ring-path.test.ts

export const RING_SIZE = 232;

const CENTER = RING_SIZE / 2;
const OUTER = CENTER;
const INNER = 82;
const CORNER = 8;
/** Half of the space between two pieces. */
const GAP = 2;
/** Smaller pieces are drawn this big, or they would be nothing but gap. */
const MIN_ANGLE = 2 * Math.asin((GAP + 1.5) / (INNER + 1.5));

/** One path per value, clockwise from the top. */
export function ringPaths(values: number[]): string[] {
  if (values.length === 1) return [closedRing()];

  let start = 0;
  return angles(values).map((angle) => {
    const path = piece(start, start + angle);
    start += angle;
    return path;
  });
}

function angles(values: number[]): number[] {
  const small = new Set<number>();
  for (;;) {
    const rest = values.reduce((sum, value, i) => (small.has(i) ? sum : sum + value), 0);
    const space = 2 * Math.PI - small.size * MIN_ANGLE;
    const result = values.map((value, i) => (small.has(i) ? MIN_ANGLE : (value / rest) * space));
    const tooSmall = result.findIndex((angle, i) => !small.has(i) && angle < MIN_ANGLE);
    if (tooSmall === -1) return result;
    small.add(tooSmall);
  }
}

/** `along` the line from the center at this angle, and `beside` it (clockwise). */
function point(angle: number, along: number, beside = 0): string {
  const x = CENTER + along * Math.sin(angle) + beside * Math.cos(angle);
  const y = CENTER - along * Math.cos(angle) + beside * Math.sin(angle);
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
}

function piece(from: number, to: number): string {
  // A narrow piece has less round corners.
  const half = Math.sin(Math.min((to - from) / 2, Math.PI / 2));
  const corner = half === 1 ? CORNER : Math.min(CORNER, (INNER * half - GAP) / (1 - half));

  // The corners are circles that touch the arc on one side and the straight end
  // on the other.
  const side = GAP + corner;
  const outerTurn = Math.asin(side / (OUTER - corner));
  const innerTurn = Math.asin(side / (INNER + corner));
  const outerEnd = Math.sqrt((OUTER - corner) ** 2 - side ** 2);
  const innerEnd = Math.sqrt((INNER + corner) ** 2 - side ** 2);

  const arc = (radius: number, long: boolean, clockwise: boolean, end: string) =>
    `A${radius} ${radius} 0 ${Number(long)} ${Number(clockwise)} ${end}`;
  const round = (end: string) => arc(Number(corner.toFixed(2)), false, true, end);

  return [
    `M${point(from + outerTurn, OUTER)}`,
    arc(OUTER, to - from - 2 * outerTurn > Math.PI, true, point(to - outerTurn, OUTER)),
    round(point(to, outerEnd, -GAP)),
    `L${point(to, innerEnd, -GAP)}`,
    round(point(to - innerTurn, INNER)),
    arc(INNER, to - from - 2 * innerTurn > Math.PI, false, point(from + innerTurn, INNER)),
    round(point(from, innerEnd, GAP)),
    `L${point(from, outerEnd, GAP)}`,
    round(point(from + outerTurn, OUTER)),
    "Z",
  ].join("");
}

/** Two circles; drawn in opposite directions, so the inside stays empty. */
function closedRing(): string {
  const circle = (radius: number, clockwise: 0 | 1) => {
    const [top, bottom] = [point(0, radius), point(Math.PI, radius)];
    const arc = `A${radius} ${radius} 0 1 ${clockwise} `;
    return `M${top}${arc}${bottom}${arc}${top}Z`;
  };
  return circle(OUTER, 1) + circle(INNER, 0);
}
