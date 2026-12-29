// What Stats, Questions left and the leaderboard say, as plain rules.
// Tests: node --test src/lib/group-stats.test.ts

import type { GroupQuestionsFeatureDTO } from "@/lib/api/types/group";

const DAY = 24 * 60 * 60 * 1000;

export const formatCount = (count: number) => count.toLocaleString("en-US");

/** 1 on the day the group starts. */
export function dayNumber(createdAt: string, now = Date.now()): number {
  return Math.max(1, Math.floor((now - Date.parse(createdAt)) / DAY) + 1);
}

/** Every group starts with questions, so those alone are nothing to count. */
export function hasNothingToCount(
  stats: { messagesCount: number; questionsByUser: unknown[]; rallyWins: unknown[] },
  members: { points: number }[]
): boolean {
  return (
    stats.messagesCount === 0 &&
    stats.questionsByUser.length === 0 &&
    stats.rallyWins.length === 0 &&
    members.every(({ points }) => points === 0)
  );
}

/** What is waiting, and how long it lasts with this many questions a day. */
export function questionsLeft(
  {
    questionsLeftCount: total,
    selfCreatedLeftCount: own,
  }: { questionsLeftCount: number; selfCreatedLeftCount: number },
  {
    questionCount,
    packQuestions,
  }: Pick<GroupQuestionsFeatureDTO["settings"], "questionCount" | "packQuestions">
) {
  const left = packQuestions === "never" ? own : total;
  const days = Math.ceil(left / questionCount);
  const time = days < 14 ? `${days} ${days === 1 ? "day" : "days"}` : `${Math.round(days / 7)} weeks`;

  return {
    left,
    title:
      left === 0
        ? "No questions left"
        : `${formatCount(left)} ${left === 1 ? "question" : "questions"} left`,
    enough: left === 0 ? null : `Enough for about ${time}`,
    fromPacks: total - own,
    own,
  };
}

export type RingPart = { label: string; value: number };

/** As many as there are chart colours. */
const MAX_PARTS = 10;

/** Biggest first. When there are too many, the smallest become "Others". */
export function ringParts(items: RingPart[]): RingPart[] {
  const parts = items.filter(({ value }) => value > 0).sort((a, b) => b.value - a.value);
  if (parts.length <= MAX_PARTS) return parts;

  const others = parts.splice(MAX_PARTS - 1).reduce((sum, { value }) => sum + value, 0);
  return [...parts, { label: "Others", value: others }];
}

/** Same points, same place: 1, 1, 3. */
export function places<M extends { points: number }>(members: M[]): { place: number; member: M }[] {
  return [...members]
    .sort((a, b) => b.points - a.points)
    .map((member, _index, sorted) => ({
      place: sorted.findIndex(({ points }) => points === member.points) + 1,
      member,
    }));
}

/** Whose name this is: the stats only carry names, faces come from the group. */
export function personNamed(
  username: string,
  members: { user: string; name: string; avatarUrl?: string }[],
  myId: string
): { id: string | null; name: string; avatarUrl?: string } {
  if (username.endsWith(" (deleted)")) return { id: null, name: "Deleted user" };

  const matches = members.filter(({ name }) => name === username);
  if (matches.length !== 1) return { id: username, name: username };

  const [{ user, avatarUrl }] = matches;
  return { id: user, name: user === myId ? "You" : username, avatarUrl };
}
