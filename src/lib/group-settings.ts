// What the group's settings say and send, as plain rules.
// Tests: node --test src/lib/group-settings.test.ts

import type { GroupFeaturesDTO, GroupWithAdminDTO, UpdateGroupInput } from "@/lib/api/types/group";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** The server's sign for "last day of the month" among the Jukebox days. */
export const LAST_DAY = 0;

const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/** "October 2024" */
export function monthOf(date: string | number): string {
  return new Date(date).toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

const NOW = "Here now";
const UNKNOWN = "Not here lately";

export function lastSeen(iso: string | undefined, now = Date.now()): string {
  if (!iso) return UNKNOWN;
  const time = Date.parse(iso);
  const past = now - time;
  // The server writes it down every five minutes.
  if (past < 6 * MINUTE) return NOW;
  if (past < HOUR) return `${Math.floor(past / MINUTE)} minutes ago`;
  if (past < DAY) return `${count(Math.floor(past / HOUR), "hour")} ago`;

  const midnight = (ms: number) => new Date(ms).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(now) - midnight(time)) / DAY);
  if (days === 1) return "Yesterday";
  return days <= 30 ? `${days} days ago` : `In ${monthOf(time)}`;
}

/** `lastSeen` as a sentence: "Last here yesterday". */
export function lastHere(seen: string): string {
  return seen === NOW || seen === UNKNOWN
    ? seen
    : `Last here ${seen[0].toLowerCase()}${seen.slice(1)}`;
}

/** You first, then whoever was here last. */
export function peopleInOrder<P extends { user: string; lastOnline?: string }>(
  people: P[],
  myId: string
): P[] {
  const time = ({ user, lastOnline }: P) =>
    user === myId ? Infinity : lastOnline ? Date.parse(lastOnline) : 0;
  return [...people].sort((a, b) => (time(a) === time(b) ? 0 : time(b) - time(a)));
}

/** Who runs the group once its admin leaves. Nobody: they were the last one. */
export function nextAdmin<P extends { user: string; joinedAt: string }>(
  people: P[],
  leaving: string
): P | undefined {
  return people
    .filter(({ user }) => user !== leaving)
    .sort((a, b) => Date.parse(a.joinedAt) - Date.parse(b.joinedAt))[0];
}

export const packsLabel = (packs: number) => (packs === 0 ? "None" : `${packs} added`);

export const questionsLabel = (questionCount: number) => `${questionCount} a day`;

/** `everyDays` from one Rally's start to the next, null for by hand. */
export const RALLY_RHYTHMS: { everyDays: number | null; short: string; long: string }[] = [
  { everyDays: 7, short: "Weekly", long: "Weekly" },
  { everyDays: 14, short: "2 weeks", long: "Every 2 weeks" },
  { everyDays: 30, short: "Monthly", long: "Monthly" },
  { everyDays: null, short: "By hand", long: "By hand" },
];

export const rhythmLabel = (everyDays: number | null) =>
  RALLY_RHYTHMS.find((rhythm) => rhythm.everyDays === everyDays)?.long ?? `Every ${everyDays} days`;

export const PHOTOBOOTH_RHYTHMS = [
  { perWeek: 0, short: "Off", long: "Off" },
  { perWeek: 1, short: "1", long: "Once a week" },
  { perWeek: 2, short: "2", long: "Twice a week" },
  { perWeek: 3, short: "3", long: "3 times a week" },
  { perWeek: 7, short: "Daily", long: "Daily" },
];

export const photoboothLabel = (perWeek: number) =>
  PHOTOBOOTH_RHYTHMS.find((rhythm) => rhythm.perWeek === perWeek)?.long ?? `${perWeek} times a week`;

/** "On the 1st, 15th and last day" */
export function daysLabel(days: number[]): string {
  if (days.length === 0) return "Never";
  if (days.length > 3) return `${days.length} days a month`;

  const names = days
    .filter((day) => day !== LAST_DAY)
    .sort((a, b) => a - b)
    .map(ordinal);
  if (days.includes(LAST_DAY)) names.push("last day");
  const last = names.pop()!;
  return `On the ${names.length > 0 ? `${names.join(", ")} and ${last}` : last}`;
}

export function ordinal(n: number): string {
  const teen = n >= 11 && n <= 13;
  return `${n}${(!teen && { 1: "st", 2: "nd", 3: "rd" }[n % 10]) || "th"}`;
}

/**
 * The settings that differ, or null. Only these may be sent: the server keeps
 * what is missing, but overwrites everything it gets.
 */
export function changedSettings<S extends object>(saved: S, draft: S): Partial<S> | null {
  const keys = (Object.keys(draft) as (keyof S)[]).filter(
    (key) => JSON.stringify(draft[key]) !== JSON.stringify(saved[key])
  );
  if (keys.length === 0) return null;
  return Object.fromEntries(keys.map((key) => [key, draft[key]])) as Partial<S>;
}

/** Why the server wouldn't take these, or null. */
export function jukeboxProblem(names: string[], days: number[]): string | null {
  const clean = names.map((name) => name.trim().toLowerCase());
  if (clean.includes("")) return "Every Jukebox needs a name.";
  if (new Set(clean).size < clean.length) return "Two Jukeboxes can’t have the same name.";
  // Without a day there would never be a new Jukebox again.
  if (days.length === 0) return "Pick at least one day.";
  return null;
}

/** Mirrors the server's per-settings-key merge onto the cached group. */
export function applyGroupPatch(group: GroupWithAdminDTO, input: UpdateGroupInput): GroupWithAdminDTO {
  const patch = input.features;
  const { photobooth } = group.features;
  const features: GroupFeaturesDTO = patch
    ? {
        questions: mergeSettings(group.features.questions, patch.questions),
        rallies: mergeSettings(group.features.rallies, patch.rallies),
        jukebox: mergeSettings(group.features.jukebox, patch.jukebox),
        ...(photobooth && { photobooth: mergeSettings(photobooth, patch.photobooth) }),
      }
    : group.features;

  return {
    ...group,
    ...(input.name === undefined ? {} : { name: input.name }),
    features,
  };
}

function mergeSettings<T extends { settings: object }>(
  feature: T,
  patch?: { settings?: Partial<T["settings"]> }
): T {
  if (!patch?.settings) return feature;
  return { ...feature, settings: { ...feature.settings, ...patch.settings } };
}
