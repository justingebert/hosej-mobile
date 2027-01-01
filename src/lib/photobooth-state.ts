// What a Photobooth says as plain rules. Tests: node --test src/lib/photobooth-state.test.ts

const HOUR = 60 * 60 * 1000;

type Photobooth = { startedAt: string; closesAt: string; sentBy: string[] };

export const isOpenNow = ({ closesAt }: { closesAt: string }, now = Date.now()) =>
  Date.parse(closesAt) > now;

/** Open, and yours is still missing: the camera is what you see. */
export function needsYou(photobooth: Photobooth, userId: string, now = Date.now()): boolean {
  return isOpenNow(photobooth, now) && !photobooth.sentBy.includes(userId);
}

export type Side = "back" | "front";

/** The camera that is on: the one you start with, then the other one. */
export function nextCamera(taken: Record<Side, string | null>, first: Side): Side {
  const second = first === "back" ? "front" : "back";
  return taken[first] ? second : first;
}

/** How many of the people in the group today are in. */
export function countIn(photobooth: Photobooth, members: { user: string }[]): number {
  return members.filter(({ user }) => photobooth.sentBy.includes(user)).length;
}

/** "2 hours late", from a full hour on. Before that nobody is late. */
export function lateLabel(sentAt: string, startedAt: string): string | null {
  const hours = Math.floor((Date.parse(sentAt) - Date.parse(startedAt)) / HOUR);
  if (hours < 1) return null;
  return `${hours} ${hours === 1 ? "hour" : "hours"} late`;
}

/** "Today 14:20", "Tuesday 14:20", and with its date once that could be another week's. */
export function startedLabel(startedAt: string, now = new Date()): string {
  const start = new Date(startedAt);
  const time = [start.getHours(), start.getMinutes()]
    .map((part) => String(part).padStart(2, "0"))
    .join(":");

  const midnight = (date: Date) => new Date(date).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(now) - midnight(start)) / (24 * HOUR));
  const day =
    days === 0
      ? "Today"
      : days === 1
        ? "Yesterday"
        : start.toLocaleDateString(
            "en-US",
            days < 7
              ? { weekday: "short" }
              : {
                  month: "short",
                  day: "numeric",
                  year: days < 365 ? undefined : "numeric",
                }
          );
  return `${day} ${time}`;
}

/** Yours first, then in the order they came in. */
export function photosInOrder<P extends { userId: string }>(photos: P[], userId: string): P[] {
  return [...photos].sort((a, b) => Number(b.userId === userId) - Number(a.userId === userId));
}

/** The small "New" on the card: until the snow is gone, on 7 January 2027. */
export const isNewFeature = (now = Date.now()) => now < new Date(2027, 0, 7).getTime();
