// The cards on the first page. Tests: node --test src/lib/group-list.test.ts
type Member = { user: string; name: string; avatarUrl?: string };
type Group = { _id: string; name: string; members: Member[] };

export type GroupCard = {
  id: string;
  name: string;
  /** How much you haven't seen. The card is black while there is something. */
  news: number;
  faces: { id: string; name: string; avatarUrl?: string }[];
  /** What a screen reader says. */
  label: string;
};

/** `news`: unseen things per group, missing when that failed to load. */
export function groupCards(
  groups: Group[],
  news: Record<string, number> = {},
  userId: string
): GroupCard[] {
  const cards = groups.map(({ _id: id, name, members }) => {
    const count = news[id] ?? 0;
    const others = members.filter(({ user }) => user !== userId);
    const room = count > 0 || groups.length === 1 ? 5 : 3;
    return {
      id,
      name,
      news: count,
      faces: (others.length > 0 ? others : members)
        .slice(0, room)
        .map(({ user, name, avatarUrl }) => ({ id: user, name, avatarUrl })),
      label: [
        name,
        count > 0 && `${count} new`,
        members.length === 1 ? "1 person" : `${members.length} people`,
      ]
        .filter(Boolean)
        .join(", "),
    };
  });
  return cards.sort((a, b) => Number(b.news > 0) - Number(a.news > 0));
}
