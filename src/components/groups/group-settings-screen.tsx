import { type Href, useRouter } from "expo-router";
import { useRef } from "react";
import { Alert, View } from "react-native";
import type { SettingsSheetRef } from "@/components/groups/feature-settings-sheet";
import { InviteButton } from "@/components/groups/invite-button";
import { JukeboxSettingsSheet } from "@/components/groups/jukebox-settings-sheet";
import { PhotoboothSettingsSheet } from "@/components/groups/photobooth-settings-sheet";
import { PacksSheet } from "@/components/groups/packs-sheet";
import { QuestionSettingsSheet } from "@/components/groups/question-settings-sheet";
import { RallySettingsSheet } from "@/components/groups/rally-settings-sheet";
import { Card } from "@/components/ui/card";
import { ErrorCard } from "@/components/ui/error-card";
import { Row, RowGroup } from "@/components/ui/row";
import { Screen } from "@/components/ui/screen";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import {
  useDeleteGroup,
  useGroup,
  useLeaveGroup,
  useResetInvite,
  useUpdateGroup,
} from "@/lib/api/groups";
import type { GroupWithAdminDTO } from "@/lib/api/types/group";
import { useAuth } from "@/lib/auth/auth-context";
import { useGroupId } from "@/lib/group-id";
import {
  daysLabel,
  photoboothLabel,
  monthOf,
  nextAdmin,
  packsLabel,
  questionsLabel,
  rhythmLabel,
} from "@/lib/group-settings";
import { toastSuccess } from "@/lib/toast";
import { usePullToRefresh } from "@/lib/use-pull-to-refresh";

export function GroupSettingsScreen() {
  const groupId = useGroupId();
  const { data: group, error, isLoadingError, isPending, isRefetching, refetch } =
    useGroup(groupId);
  const pull = usePullToRefresh(refetch);

  return (
    <Screen {...pull}>
      {isPending ? (
        <SettingsSkeleton />
      ) : isLoadingError ? (
        <ErrorCard
          title="Couldn’t load the settings"
          error={error}
          onRetry={refetch}
          isRetrying={isRefetching}
        />
      ) : (
        <Settings group={group!} />
      )}
    </Screen>
  );
}

function Settings({ group }: { group: GroupWithAdminDTO }) {
  const router = useRouter();
  const { user } = useAuth();
  const myId = user?.id ?? "";
  const { _id: groupId, name, members, userIsAdmin } = group;
  const { questions, rallies, jukebox, photobooth } = group.features;
  const adminName = members.find((member) => member.user === group.admin)?.name;

  const updateGroup = useUpdateGroup(groupId);
  const resetInvite = useResetInvite(groupId);
  const leaveGroup = useLeaveGroup(groupId);
  const deleteGroup = useDeleteGroup(groupId);

  const questionsSheet = useRef<SettingsSheetRef>(null);
  const packsSheet = useRef<SettingsSheetRef>(null);
  const photoboothSheet = useRef<SettingsSheetRef>(null);
  const rallySheet = useRef<SettingsSheetRef>(null);
  const jukeboxSheet = useRef<SettingsSheetRef>(null);

  const backToGroups = (message: string) => {
    router.dismissTo("/");
    toastSuccess(message);
  };

  const askNewLink = () =>
    Alert.alert(
      "Make a new invite link?",
      "The old link stops working. Whoever hasn’t used it yet needs the new one.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "New link",
          onPress: () =>
            resetInvite.mutate(undefined, {
              onSuccess: () => toastSuccess("The new invite link is ready"),
            }),
        },
      ]
    );

  const askLeave = () => {
    const successor = nextAdmin(members, myId);
    Alert.alert(
      `Leave ${name}?`,
      !successor
        ? "You’re the last one here, so this deletes the group for good."
        : [
            userIsAdmin && `${successor.name} will run the group from then on.`,
            "You need an invite link to come back.",
          ]
            .filter(Boolean)
            .join(" "),
      [
        { text: "Cancel", style: "cancel" },
        {
          text: successor ? "Leave" : "Leave and delete",
          style: "destructive",
          onPress: () =>
            leaveGroup.mutate(myId, { onSuccess: () => backToGroups(`You left ${name}`) }),
        },
      ]
    );
  };

  const askDelete = () =>
    Alert.alert(
      `Delete ${name}?`,
      "Its questions, photos, songs and chats are gone for everyone. This can’t be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () =>
            deleteGroup.mutate(undefined, { onSuccess: () => backToGroups(`${name} is deleted`) }),
        },
      ]
    );

  const runBy = userIsAdmin ? "you" : adminName;

  return (
    <>
      <Card className="pt-[22px]">
        <Text variant="headline" className="px-1" numberOfLines={2}>
          {name}
        </Text>
        <Text className="mb-4 mt-1 px-1 text-muted-foreground">
          Started {monthOf(group.createdAt)}
          {runBy ? `, run by ${runBy}` : null}
        </Text>
        <InviteButton groupId={groupId} groupName={name} />
      </Card>

      <RowGroup>
        <Row
          label="People"
          value={String(members.length)}
          arrow
          onPress={() => router.push(`/groups/${groupId}/people` as Href)}
        />
        <Row
          label="Questions"
          value={questionsLabel(questions.settings.questionCount)}
          arrow
          onPress={() => questionsSheet.current?.present()}
        />
        <Row
          label="Packs"
          // A group saved on the phone before Rally packs has no list of them.
          value={packsLabel(
            questions.settings.packs.length + (rallies.settings.packs?.length ?? 0)
          )}
          arrow
          onPress={() => packsSheet.current?.present()}
        />
        {photobooth ? (
          <Row
            label="Photobooth"
            value={photoboothLabel(photobooth.settings.perWeek)}
            arrow
            onPress={() => photoboothSheet.current?.present()}
          />
        ) : null}
        <Row
          label="Rally"
          value={rhythmLabel(rallies.settings.everyDays)}
          arrow
          onPress={() => rallySheet.current?.present()}
        />
        <Row
          label="Jukebox"
          value={daysLabel(jukebox.settings.activationDays)}
          arrow
          onPress={() => jukeboxSheet.current?.present()}
        />
      </RowGroup>

      <RowGroup>
        {userIsAdmin ? <Row label="New invite link" onPress={askNewLink} /> : null}
        <Row label="Leave group" destructive onPress={askLeave} />
        {userIsAdmin ? <Row label="Delete group" destructive onPress={askDelete} /> : null}
      </RowGroup>

      {/* Only what changed may be saved, see `changedSettings`. */}
      <QuestionSettingsSheet
        ref={questionsSheet}
        settings={questions.settings}
        canEdit={userIsAdmin}
        adminName={adminName}
        onSave={(settings) => updateGroup.mutate({ features: { questions: { settings } } })}
      />
      <PacksSheet
        ref={packsSheet}
        groupId={groupId}
        canEdit={userIsAdmin}
        adminName={adminName}
      />
      {photobooth ? (
        <PhotoboothSettingsSheet
          ref={photoboothSheet}
          settings={photobooth.settings}
          canEdit={userIsAdmin}
          adminName={adminName}
          onSave={(settings) => updateGroup.mutate({ features: { photobooth: { settings } } })}
        />
      ) : null}
      <RallySettingsSheet
        ref={rallySheet}
        settings={rallies.settings}
        canEdit={userIsAdmin}
        adminName={adminName}
        onSave={(settings) => updateGroup.mutate({ features: { rallies: { settings } } })}
      />
      <JukeboxSettingsSheet
        ref={jukeboxSheet}
        settings={jukebox.settings}
        canEdit={userIsAdmin}
        adminName={adminName}
        onSave={(settings) => updateGroup.mutate({ features: { jukebox: { settings } } })}
      />
    </>
  );
}

function SettingsSkeleton() {
  return (
    <View className="gap-2.5" accessible accessibilityLabel="Loading">
      <Card>
        <Skeleton className="ml-1 mt-1 h-9 w-[150px]" />
        <Skeleton className="mb-5 ml-1 mt-5 h-4 w-[210px]" />
        <Skeleton className="h-[52px] rounded-full" />
      </Card>
      <Skeleton className="h-[274px] rounded-[28px]" />
      <Skeleton className="h-[164px] rounded-[28px]" />
    </View>
  );
}
