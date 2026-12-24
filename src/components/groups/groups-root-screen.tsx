import { type Href, useRouter } from "expo-router";
import { useCallback, useRef } from "react";
import { View } from "react-native";
import {
  OnboardingSheet,
  useAutoPresentOnboarding,
  type OnboardingSheetRef,
} from "@/components/onboarding/onboarding-sheet";
import { AvatarStack } from "@/components/ui/avatar-stack";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorCard } from "@/components/ui/error-card";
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

  const onboardingRef = useRef<OnboardingSheetRef>(null);
  useAutoPresentOnboarding(onboardingRef);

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
      <Screen
        fill={hasNoGroups}
        {...pull}
        contentContainerClassName="grow gap-2.5 px-5 pt-1.5"
      >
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
          <NoGroups />
        ) : (
          cards.map((card) => <GroupCard key={card.id} card={card} alone={cards.length === 1} />)
        )}
      </Screen>

      {hasNoGroups ? null : (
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
      )}

      <OnboardingSheet ref={onboardingRef} />
    </View>
  );
}

/** `alone`: the only group fills the page. */
function GroupCard({ card, alone }: { card: GroupCardData; alone: boolean }) {
  const router = useRouter();
  const { id, name, news, faces, label } = card;
  const open = () => router.push(`/groups/${id}/dashboard` as Href);

  if (news === 0 && !alone) {
    return (
      <Card
        size="small"
        className="min-h-[84px] flex-row items-center justify-between gap-4 py-3.5 pl-6 pr-5"
        accessibilityLabel={label}
        onPress={open}
      >
        <Text variant="heading" className="flex-1" numberOfLines={1}>
          {name}
        </Text>
        <AvatarStack people={faces} size={32} />
      </Card>
    );
  }

  return (
    <Card
      tone={news > 0 ? "active" : "plain"}
      className={
        alone
          ? "min-h-[280px] grow justify-between px-6 pb-6"
          : "min-h-[156px] justify-between gap-4 py-5 pl-6 pr-[22px]"
      }
      accessibilityLabel={label}
      onPress={open}
    >
      <Text variant={alone ? "headline" : "title"} numberOfLines={1}>
        {name}
      </Text>
      <View className="flex-row items-center justify-between gap-3">
        <AvatarStack people={faces} size={alone ? 40 : 36} />
        {news > 0 ? <Text className="font-semibold">{news} new</Text> : null}
      </View>
    </Card>
  );
}

function NoGroups() {
  const router = useRouter();

  return (
    <Card className="grow">
      <Text variant="headline" className="px-1">
        No groups yet
      </Text>
      <Text className="mt-auto px-1 pb-[18px] pt-6 text-muted-foreground">
        Start one with your friends, or join theirs with a link.
      </Text>
      <Button size="lg" onPress={() => router.push("/groups/create")}>
        <Text>New group</Text>
      </Button>
      <Button
        size="lg"
        variant="secondary"
        className="mt-2"
        onPress={() => router.push("/groups/join")}
      >
        <Text>Join with a link</Text>
      </Button>
    </Card>
  );
}

function GroupsSkeleton() {
  return (
    <View className="gap-2.5" accessible accessibilityLabel="Loading">
      <Card className="min-h-[156px] pl-6 pt-7">
        <Skeleton className="h-[30px] w-[150px]" />
      </Card>
      <Card className="min-h-[156px] pl-6 pt-7">
        <Skeleton className="h-[30px] w-[220px]" />
      </Card>
      <Card size="small" className="min-h-[84px] justify-center py-0 pl-6">
        <Skeleton className="h-[26px] w-[120px]" />
      </Card>
      <Card size="small" className="min-h-[84px] justify-center py-0 pl-6">
        <Skeleton className="h-[26px] w-[160px]" />
      </Card>
    </View>
  );
}
