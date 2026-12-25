import { Ellipsis } from "lucide-react-native";
import { useRef, useState } from "react";
import { Alert, View } from "react-native";
import { InviteButton } from "@/components/groups/invite-button";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { ErrorCard } from "@/components/ui/error-card";
import { Icon } from "@/components/ui/icon";
import { RowGroup } from "@/components/ui/row";
import { Screen } from "@/components/ui/screen";
import { Sheet, type SheetHandle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useGroup, useRemoveMember } from "@/lib/api/groups";
import type { GroupMemberDTO, GroupWithAdminDTO } from "@/lib/api/types/group";
import { useAuth } from "@/lib/auth/auth-context";
import { useGroupId } from "@/lib/group-id";
import { lastHere, lastSeen, peopleInOrder } from "@/lib/group-settings";
import { useReportAction } from "@/lib/moderation";
import { toastSuccess } from "@/lib/toast";
import { usePullToRefresh } from "@/lib/use-pull-to-refresh";

export function GroupPeopleScreen() {
  const groupId = useGroupId();
  const { data: group, error, isLoadingError, isPending, isRefetching, refetch } =
    useGroup(groupId);
  const pull = usePullToRefresh(refetch);

  return (
    <View className="flex-1 bg-background">
      <Screen {...pull} contentContainerClassName="px-5 pb-5 pt-2.5">
        {isPending ? (
          <PeopleSkeleton />
        ) : isLoadingError ? (
          <ErrorCard
            title="Couldn’t load the people"
            error={error}
            onRetry={refetch}
            isRetrying={isRefetching}
          />
        ) : (
          <People group={group!} />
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

function People({ group }: { group: GroupWithAdminDTO }) {
  const { user } = useAuth();
  const myId = user?.id ?? "";
  const report = useReportAction();
  const removeMember = useRemoveMember(group._id);

  const sheet = useRef<SheetHandle>(null);
  const [picked, setPicked] = useState<GroupMemberDTO | null>(null);
  // Asked once the sheet is gone: only then is there room for the next question.
  const next = useRef<(() => void) | null>(null);
  const closeAnd = (action: () => void) => {
    next.current = action;
    sheet.current?.dismiss();
  };

  const open = (person: GroupMemberDTO) => {
    setPicked(person);
    sheet.current?.present();
  };

  const askReport = ({ user: id, name }: GroupMemberDTO) =>
    report("person", {
      targetType: "user",
      targetId: id,
      reportedUser: id,
      groupId: group._id,
      content: name,
    });

  const askRemove = ({ user: id, name }: GroupMemberDTO) =>
    Alert.alert(
      `Remove ${name}?`,
      `${name} can no longer open ${group.name}. The invite link still works, so make a new one if ${name} shouldn’t come back.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () =>
            removeMember.mutate(id, { onSuccess: () => toastSuccess(`${name} was removed`) }),
        },
      ]
    );

  return (
    <>
      <RowGroup>
        {peopleInOrder(group.members, myId).map((person) => {
          const mine = person.user === myId;
          const admin = person.user === group.admin;
          const seen = lastSeen(person.lastOnline);
          return (
            <View key={person.user} className="min-h-[62px] flex-row items-center gap-3 px-5 py-2">
              <UserAvatar
                id={person.user}
                name={person.name}
                avatarUrl={person.avatarUrl}
                size={42}
              />
              <View className="flex-1" accessible>
                <Text className="font-semibold" numberOfLines={1}>
                  {person.name}
                </Text>
                <Text variant="secondary">
                  {mine ? (admin ? "You, admin" : "You") : admin ? `Admin, ${lower(seen)}` : seen}
                </Text>
              </View>
              {mine ? null : (
                <Button
                  variant="ghost"
                  size="icon"
                  className="-mr-3"
                  accessibilityLabel={`More for ${person.name}`}
                  onPress={() => open(person)}
                >
                  <Icon as={Ellipsis} size={22} strokeWidth={2.4} />
                </Button>
              )}
            </View>
          );
        })}
      </RowGroup>

      <Sheet
        ref={sheet}
        onDismiss={() => {
          next.current?.();
          next.current = null;
        }}
      >
        {picked ? (
          <>
            <View className="flex-row items-center gap-3.5 pb-1 pt-3">
              <UserAvatar
                id={picked.user}
                name={picked.name}
                avatarUrl={picked.avatarUrl}
                size={56}
              />
              <View className="flex-1">
                <Text variant="question" numberOfLines={1}>
                  {picked.name}
                </Text>
                <Text className="text-muted-foreground">{lastHere(lastSeen(picked.lastOnline))}</Text>
              </View>
            </View>
            <View className="gap-2">
              <Button
                size="lg"
                variant="secondary"
                onPress={() => closeAnd(() => askReport(picked))}
              >
                <Text numberOfLines={1}>Report {picked.name}</Text>
              </Button>
              {group.userIsAdmin ? (
                <Button
                  size="lg"
                  variant="secondary"
                  onPress={() => closeAnd(() => askRemove(picked))}
                >
                  <Text className="text-destructive" numberOfLines={1}>
                    Remove from {group.name}
                  </Text>
                </Button>
              ) : null}
              <Button size="lg" variant="secondary" onPress={() => sheet.current?.dismiss()}>
                <Text>Cancel</Text>
              </Button>
            </View>
          </>
        ) : null}
      </Sheet>
    </>
  );
}

const lower = (text: string) => `${text[0].toLowerCase()}${text.slice(1)}`;

function PeopleSkeleton() {
  return (
    <View accessible accessibilityLabel="Loading" className="rounded-[28px] bg-card px-5">
      {[0, 1, 2, 3, 4, 5].map((index) => (
        <View key={index} className="h-[62px] flex-row items-center gap-3">
          <Skeleton className="size-[42px] rounded-full" />
          <View className="gap-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-20" />
          </View>
        </View>
      ))}
    </View>
  );
}
