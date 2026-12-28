import { type Href, useRouter } from "expo-router";
import { useCallback } from "react";
import { View } from "react-native";
import { AvatarStack } from "@/components/ui/avatar-stack";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CountBadge } from "@/components/ui/count-badge";
import { ErrorCard } from "@/components/ui/error-card";
import { PageNote } from "@/components/ui/page-note";
import { Screen } from "@/components/ui/screen";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { useGroupsActivity } from "@/lib/api/activity";
import { useGroups } from "@/lib/api/groups";
import { useAuth } from "@/lib/auth/auth-context";
import { groupCards, type GroupCard as GroupCardData } from "@/lib/group-list";
import { usePullToRefresh } from "@/lib/use-pull-to-refresh";
import { useRefetchOnReturn } from "@/lib/use-refetch-on-return";

export function GroupsRootScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { data, error, isLoadingError, isPending, isRefetching, refetch } = useGroups();
  // Decides the order, so the cards wait for it. If it fails, nothing is new.
  const activity = useGroupsActivity();
  const cards = groupCards(data?.groups ?? [], activity.data, user?.id ?? "");
  const hasNoGroups = data?.groups.length === 0;

  // The page stays alive below a group, and something may be new in the others.
  const refetchActivity = activity.refetch;
  const refetchAll = useCallback(
    () => Promise.all([refetch(), refetchActivity()]),
    [refetch, refetchActivity]
  );
  useRefetchOnReturn(refetchAll);
  const pull = usePullToRefresh(refetchAll);

  return (
    <View className="flex-1 bg-background">
      <Screen {...pull} contentContainerClassName="grow gap-2.5 px-5 pt-1.5">
        <Text variant="title" className="mb-3">
          Groups
        </Text>
        {isPending || activity.isPending ? (
          <GroupsSkeleton />
        ) : isLoadingError ? (
          <ErrorCard
            title="Couldn’t load your groups"
            error={error}
            onRetry={refetchAll}
            isRetrying={isRefetching}
          />
        ) : hasNoGroups ? (
          <PageNote
            title="No groups yet"
            line="Start one with your friends, or join theirs with a link."
          />
        ) : (
          cards.map((card) => <GroupCard key={card.id} card={card} />)
        )}
      </Screen>

      <BottomBar>
        <View className="flex-row gap-2.5">
          <Button
            size="lg"
            variant="secondary"
            className="flex-1"
            onPress={() => router.push("/groups/join")}
          >
            <Text>Join</Text>
          </Button>
          <Button
            size="lg"
            variant="secondary"
            className="flex-1"
            onPress={() => router.push("/groups/create")}
          >
            <Text>New group</Text>
          </Button>
        </View>
      </BottomBar>
    </View>
  );
}

/** All the same size. Black with a number: something is new. */
function GroupCard({ card }: { card: GroupCardData }) {
  const router = useRouter();
  const { id, name, news, faces, label } = card;

  return (
    <View>
      <Card
        size="small"
        tone={news > 0 ? "active" : "plain"}
        className="min-h-[84px] flex-row items-center justify-between gap-4 py-3.5 pl-6 pr-5"
        accessibilityLabel={label}
        onPress={() => router.push(`/groups/${id}/dashboard` as Href)}
      >
        <Text variant="heading" className="flex-1" numberOfLines={1}>
          {name}
        </Text>
        <AvatarStack people={faces} size={32} />
      </Card>
      <CountBadge count={news} />
    </View>
  );
}

function GroupsSkeleton() {
  return (
    <View className="gap-2.5" accessible accessibilityLabel="Loading">
      {[150, 190, 120, 160].map((width) => (
        <Card key={width} size="small" className="min-h-[84px] justify-center py-0 pl-6">
          <Skeleton className="h-[26px]" style={{ width }} />
        </Card>
      ))}
    </View>
  );
}
