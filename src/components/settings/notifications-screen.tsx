import { Linking, View } from "react-native";
import { NotificationPreview } from "@/components/settings/notification-preview";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorCard } from "@/components/ui/error-card";
import { Row, RowGroup } from "@/components/ui/row";
import { Screen } from "@/components/ui/screen";
import { Segmented } from "@/components/ui/segmented";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Text } from "@/components/ui/text";
import { useGroups } from "@/lib/api/groups";
import type {
  NotificationLanguage,
  NotificationPrefKey,
  NotificationStyle,
  UserDTO,
} from "@/lib/api/types/user";
import { useUpdateUser, useUser } from "@/lib/api/user";
import { newQuestionText } from "@/lib/notification-text";
import { usePushPermission } from "@/lib/push/hooks";
import { usePullToRefresh } from "@/lib/use-pull-to-refresh";

const KINDS: { key: NotificationPrefKey; label: string }[] = [
  { key: "questionNew", label: "New questions" },
  { key: "rallyNew", label: "New Rallies" },
  { key: "jukeboxNew", label: "New Jukebox" },
  { key: "chatMessage", label: "Chat messages" },
];

const LANGUAGES: { label: string; value: NotificationLanguage }[] = [
  { label: "English", value: "en" },
  { label: "Deutsch", value: "de" },
];

const STYLES: { label: string; value: NotificationStyle }[] = [
  { label: "Normal", value: "default" },
  { label: "Chaos", value: "chaos" },
];

export function NotificationsScreen() {
  const { data: user, error, isLoadingError, isPending, isRefetching, refetch } = useUser();
  const pull = usePullToRefresh(refetch);
  const permission = usePushPermission();
  const isOff = permission.state === "ask" || permission.state === "blocked";

  return (
    <Screen {...pull} fill={isOff}>
      {isPending || !permission.state ? (
        <NotificationsSkeleton />
      ) : isLoadingError ? (
        <ErrorCard
          title="Couldn’t load your notifications"
          error={error}
          onRetry={refetch}
          isRetrying={isRefetching}
        />
      ) : isOff ? (
        <NotificationsOff permission={permission} />
      ) : (
        <NotificationSettings user={user!} />
      )}
    </Screen>
  );
}

function NotificationsOff({ permission }: { permission: ReturnType<typeof usePushPermission> }) {
  const canAsk = permission.state === "ask";

  return (
    <Card className="grow">
      <Text variant="headline" className="px-1">
        Notifications are off
      </Text>
      <Text className="mt-auto px-1 pb-[18px] pt-6 text-muted-foreground">
        {canAsk
          ? "Turn them on to hear when something happens in your groups. Then choose which ones you want."
          : "Your phone is blocking them for HoseJ. Turn them on there, then choose here which ones you want."}
      </Text>
      <Button
        size="lg"
        disabled={permission.isAsking}
        onPress={() => (canAsk ? void permission.ask() : void Linking.openSettings())}
      >
        <Text>{canAsk ? "Turn on notifications" : "Open phone settings"}</Text>
      </Button>
    </Card>
  );
}

function NotificationSettings({ user }: { user: UserDTO }) {
  const updatePrefs = useUpdateUser();
  const updateLanguage = useUpdateUser();
  const updateStyle = useUpdateUser();
  const { data } = useGroups();

  // Shows the new choice while it is being saved.
  const language =
    (updateLanguage.isPending && updateLanguage.variables.notificationLanguage) ||
    user.notificationLanguage;
  const style =
    (updateStyle.isPending && updateStyle.variables.notificationStyle) || user.notificationStyle;

  return (
    <View className="gap-[18px]">
      <RowGroup>
        {KINDS.map(({ key, label }) => (
          <Row key={key} label={label}>
            <Switch
              label={label}
              value={user.notificationPrefs[key]}
              onValueChange={(value) => updatePrefs.mutate({ notificationPrefs: { [key]: value } })}
            />
          </Row>
        ))}
      </RowGroup>

      <Card className="px-2.5 pb-2.5 pt-5">
        <Text variant="heading" className="mb-3 px-3">
          How they sound
        </Text>
        {/* As tall as the longest one, or the switches below would jump. */}
        <View className="mb-3.5 min-h-[88px]">
          <NotificationPreview
            {...newQuestionText(language, style, data?.groups[0]?.name ?? "HoseJ")}
          />
        </View>
        <View className="gap-2">
          <Segmented
            stretch
            options={LANGUAGES}
            value={language}
            onChange={(notificationLanguage) => updateLanguage.mutate({ notificationLanguage })}
          />
          <Segmented
            stretch
            options={STYLES}
            value={style}
            onChange={(notificationStyle) => updateStyle.mutate({ notificationStyle })}
          />
        </View>
      </Card>
    </View>
  );
}

function NotificationsSkeleton() {
  return (
    <View className="gap-[18px]" accessible accessibilityLabel="Loading">
      <Skeleton className="h-[219px] rounded-[28px]" />
      <Skeleton className="h-[240px] rounded-[32px]" />
    </View>
  );
}
