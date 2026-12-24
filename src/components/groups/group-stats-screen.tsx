import { type Href, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef } from "react";
import { View } from "react-native";
import { FillRow } from "@/components/groups/fill-row";
import { BigNumberCard, NumberCard, NumberCards } from "@/components/groups/number-cards";
import { RingChart } from "@/components/groups/ring-chart";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorCard } from "@/components/ui/error-card";
import { Screen } from "@/components/ui/screen";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useGroup } from "@/lib/api/groups";
import { useGroupStats } from "@/lib/api/stats";
import type { GroupStatsDTO, GroupWithAdminDTO } from "@/lib/api/types/group";
import { useAuth } from "@/lib/auth/auth-context";
import { useGroupId } from "@/lib/group-id";
import {
  dayNumber,
  hasNothingToCount,
  personNamed,
  questionsLeft,
  ringParts,
} from "@/lib/group-stats";
import { usePullToRefresh } from "@/lib/use-pull-to-refresh";

const KINDS: Record<string, string> = {
  custom: "Custom",
  users: "People",
  text: "Text",
  pairing: "Pairing",
  rating: "Rating",
  image: "Pictures",
};

export function GroupStatsScreen() {
  const groupId = useGroupId();
  const group = useGroup(groupId);
  const stats = useGroupStats(groupId);

  const refetchGroup = group.refetch;
  const refetchStats = stats.refetch;
  const refetch = useCallback(
    () => Promise.all([refetchGroup(), refetchStats()]),
    [refetchGroup, refetchStats]
  );

  // The tab stays alive in the background, and answers and messages come from
  // other pages.
  const opened = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (opened.current) void refetch();
      opened.current = true;
    }, [refetch])
  );

  const pull = usePullToRefresh(refetch);

  // Old numbers are better than none: only a failed first load is an error.
  const isError = group.isLoadingError || stats.isLoadingError;
  const isNew =
    !!group.data && !!stats.data && hasNothingToCount(stats.data, group.data.members);

  return (
    <Screen fill={isNew} {...pull}>
      {group.isPending || stats.isPending ? (
        <StatsSkeleton />
      ) : isError ? (
        <ErrorCard
          title="Couldn’t load the stats"
          error={stats.error ?? group.error}
          onRetry={refetch}
          isRetrying={group.isRefetching || stats.isRefetching}
        />
      ) : isNew ? (
        <NothingYet group={group.data!} />
      ) : (
        <Stats group={group.data!} stats={stats.data!} />
      )}
    </Screen>
  );
}

function Stats({ group, stats }: { group: GroupWithAdminDTO; stats: GroupStatsDTO }) {
  const { user } = useAuth();
  const days = dayNumber(group.createdAt);
  const person = (username: string) => personNamed(username, group.members, user?.id ?? "");

  const writers = ringParts(
    stats.questionsByUser.map(({ username, count }) => ({
      label: person(username).name,
      value: count,
    }))
  );
  const kinds = ringParts(
    stats.questionsByType.map(({ _id, count }) => ({ label: KINDS[_id] ?? _id, value: count }))
  );

  return (
    <>
      <BigNumberCard value={days} label={days === 1 ? "day together" : "days together"} />
      <NumberCards>
        <NumberCard
          value={stats.questionsUsedCount}
          label={stats.questionsUsedCount === 1 ? "question" : "questions"}
        />
        <NumberCard
          value={stats.messagesCount}
          label={stats.messagesCount === 1 ? "message" : "messages"}
        />
      </NumberCards>

      {writers.length > 0 ? (
        <RingChart
          title="Who writes the questions"
          totalLabel="written by you all"
          parts={writers}
        />
      ) : null}
      {kinds.length > 0 ? (
        <RingChart title="Kinds of questions" totalLabel="questions" parts={kinds} />
      ) : null}

      <QuestionsLeft groupId={group._id} stats={stats} />

      {stats.rallyWins.length > 0 ? (
        <RallyWins
          winners={stats.rallyWins.map(({ username, wins }) => ({ ...person(username), wins }))}
        />
      ) : null}
    </>
  );
}

function QuestionsLeft({ groupId, stats }: { groupId: string; stats: GroupStatsDTO }) {
  const router = useRouter();
  const { title, enough } = questionsLeft(stats);

  return (
    <Card
      size="small"
      className="min-h-[92px] flex-row items-center justify-between gap-3 px-[22px] py-4"
      accessibilityLabel={[title, enough, enough ? "Details" : "Write a question"]
        .filter(Boolean)
        .join(", ")}
      onPress={() =>
        // `navigate`, because Create is a tab.
        enough
          ? router.push(`/groups/${groupId}/remaining` as Href)
          : router.navigate(`/groups/${groupId}/create?tab=question` as Href)
      }
    >
      <View className="flex-1">
        <Text variant="heading">{title}</Text>
        <Text className="text-muted-foreground">{enough ?? "Write a question"}</Text>
      </View>
      {enough ? <Text className="font-semibold">Details</Text> : null}
    </Card>
  );
}

type Winner = ReturnType<typeof personNamed> & { wins: number };

function RallyWins({ winners }: { winners: Winner[] }) {
  const most = Math.max(...winners.map(({ wins }) => wins));

  return (
    <View className="mt-[18px] gap-2">
      <Text variant="heading" className="mb-0.5">
        Rally wins
      </Text>
      {winners.map(({ wins, ...person }, index) => {
        const weight = wins === most ? "font-bold" : "font-medium";
        return (
          <FillRow
            key={index}
            // Never full, or the longest bar wouldn't look like one.
            percent={(wins / most) * 82}
            label={`${person.name}, ${wins} ${wins === 1 ? "win" : "wins"}`}
            className="min-h-[52px] rounded-[18px] py-2 pl-2.5 pr-[18px]"
          >
            <UserAvatar {...person} size={34} />
            <Text className={`flex-1 ${weight}`} numberOfLines={1}>
              {person.name}
            </Text>
            <Text className={weight} style={{ fontVariant: ["tabular-nums"] }}>
              {wins}
            </Text>
          </FillRow>
        );
      })}
    </View>
  );
}

function NothingYet({ group }: { group: GroupWithAdminDTO }) {
  const router = useRouter();

  return (
    <Card className="grow">
      <Text variant="headline" className="px-1">
        Day {dayNumber(group.createdAt)}
      </Text>
      <Text className="mt-auto px-1 pb-[18px] pt-6 text-muted-foreground">
        There’s nothing to count yet. It starts with your first answer.
      </Text>
      <Button size="lg" onPress={() => router.push(`/groups/${group._id}/question` as Href)}>
        <Text>Answer</Text>
      </Button>
    </Card>
  );
}

function StatsSkeleton() {
  return (
    <View className="gap-2.5" accessible accessibilityLabel="Loading">
      <Card className="px-6 pb-[22px] pt-6">
        <Skeleton className="my-3 h-[72px] w-[170px]" />
        <Skeleton className="mb-1 mt-2.5 h-5 w-[140px]" />
      </Card>
      <NumberCards>
        {[0, 1].map((index) => (
          <Card key={index} size="small" className="flex-1 px-5 pb-[18px]">
            <Skeleton className="my-2 h-7 w-20" />
            <Skeleton className="my-1 h-3.5 w-[84px]" />
          </Card>
        ))}
      </NumberCards>
      <Card className="px-6 pb-6 pt-5">
        <Skeleton className="mb-5 mt-1 h-5 w-[230px]" />
        <View className="size-[232px] self-center rounded-full border-[34px] border-control" />
      </Card>
    </View>
  );
}
