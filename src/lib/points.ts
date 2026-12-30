/** What the server gives for each of these (`POINT_CONFIG.ts` in the web repo). */
export const POINTS = {
  question: 3,
  questionVote: 1,
  rally: 3,
  rallyPhoto: 2,
  rallyVote: 1,
  photobooth: 1,
} as const;

/** A place on the screen. */
export type Spot = { x: number; y: number };
/** Points on their way from the button you pressed to the trophy. */
export type Flight = { id: number; points: number; from: Spot | null };

let pressed: Spot | null = null;
let flight: Flight | null = null;
let count = 0;
const listeners = new Set<() => void>();

function change(next: Flight | null) {
  flight = next;
  listeners.forEach((listener) => listener());
}

/** Every `Button` says where it is when it is pressed, so none has to know about points. */
export function rememberPress(middle: Spot) {
  pressed = middle;
}

export function lastPress(): Spot | null {
  return pressed;
}

export function flyPoints(points: number, from: Spot | null) {
  count += 1;
  change({ id: count, points, from });
}

/** Leaves a newer one alone. */
export function endFlight(id: number) {
  if (flight?.id === id) change(null);
}

export function currentFlight(): Flight | null {
  return flight;
}

export function subscribeToFlight(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
