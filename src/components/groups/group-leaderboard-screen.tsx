import { View } from "react-native";
import { InviteButton } from "@/components/groups/invite-button";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Card } from "@/components/ui/card";
import { ErrorCard } from "@/components/ui/error-card";
import { Screen } from "@/components/ui/screen";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useGroup } from "@/lib/api/groups";
import type { GroupMemberDTO } from "@/lib/api/types/group";
import { useAuth } from "@/lib/auth/auth-context";
import { useGroupId } from "@/lib/group-id";
import { formatCount, places } from "@/lib/group-stats";
import { usePullToRefresh } from "@/lib/use-pull-to-refresh";
import { cn } from "@/lib/utils";

export function GroupLeaderboardScreen() {
  const groupId = useGroupId();
  const { user } = useAuth();
  const { data: group, error, isLoadingError, isPending, isRefetching, refetch } =
    useGroup(groupId);
  const pull = usePullToRefresh(refetch);

  return (
    <View className="flex-1 bg-background">
      <Screen
        {...pull}
        contentContainerClassName="px-5 pb-5 pt-2.5"
      >
        {isPending ? (
          <LeaderboardSkeleton />
        ) : isLoadingError ? (
          <ErrorCard
            title="Couldn’t load the leaderboard"
            error={error}
            onRetry={refetch}
            isRetrying={isRefetching}
          />
        ) : (
          <Card size="section" className="p-1.5">
            {places(group!.members).map(({ place, member }) => (
              <Place
                key={member.user}
                place={place}
                member={member}
                mine={member.user === user?.id}
              />
            ))}
          </Card>
        )}
      </Screen>
      {group ? (
        <BottomBar>
          <InviteButton groupId={groupId} groupName={group.name} variant="secondary" />
        </BottomBar>
      ) : null}
    </View>
  );
}

function Place({
  place,
  member: { user, name, avatarUrl, points, streak },
  mine,
}: {
  place: number;
  member: GroupMemberDTO;
  mine: boolean;
}) {
  const top = place <= 3;
  const shownName = mine ? "You" : name;
  // One day is nothing in a row yet.
  const days = streak > 1 ? `${formatCount(streak)} days in a row` : null;

  return (
    <View
      accessible
      accessibilityLabel={[
        `Place ${place}`,
        shownName,
        `${points} ${points === 1 ? "point" : "points"}`,
        days,
      ]
        .filter(Boolean)
        .join(", ")}
      className={cn(
        "min-h-[62px] flex-row items-center gap-3 rounded-[20px] py-2 pl-3 pr-4",
        mine && "bg-card"
      )}
      style={{ borderCurve: "continuous" }}
    >
      <Text
        className={cn(
          "min-w-6 text-center",
          top ? "font-semibold" : "text-subtle-foreground"
        )}
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {place}
      </Text>
      <UserAvatar id={user} name={name} avatarUrl={avatarUrl} size={42} />
      <View className="flex-1">
        <Text className="font-semibold" numberOfLines={1}>
          {shownName}
        </Text>
        {days ? (
          <Text variant="secondary" className={mine ? "text-muted-foreground" : undefined}>
            {days}
          </Text>
        ) : null}
      </View>
      <Text
        className={top ? "text-[22px] font-bold leading-[28px]" : undefined}
        maxFontSizeMultiplier={top ? 1.5 : 2}
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {formatCount(points)}
      </Text>
    </View>
  );
}

function LeaderboardSkeleton() {
  return (
    <Card size="section" accessible accessibilityLabel="Loading" className="p-1.5">
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <View key={index} className="h-[62px] flex-row items-center gap-3 pl-3 pr-4">
          <Skeleton className="h-4 w-6" />
          <Skeleton className="size-[42px] rounded-full" />
          <View className="flex-1">
            <Skeleton className="h-4 w-28" />
          </View>
          <Skeleton className="h-5 w-14" />
        </View>
      ))}
    </Card>
  );
}
