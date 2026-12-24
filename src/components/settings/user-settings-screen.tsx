import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, View } from "react-native";
import { openLegalPage, reportProblem } from "@/components/help/contact";
import { copyId, useLogOut } from "@/components/settings/log-out";
import { AvatarMenu } from "@/components/ui/avatar-menu";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorCard } from "@/components/ui/error-card";
import { Row, RowGroup } from "@/components/ui/row";
import { Screen } from "@/components/ui/screen";
import { Skeleton } from "@/components/ui/skeleton";
import { Text } from "@/components/ui/text";
import { UserAvatar } from "@/components/ui/user-avatar";
import { getErrorMessage } from "@/lib/api/client";
import type { UserDTO } from "@/lib/api/types/user";
import { useDeleteUser, useUpdateUser, useUploadAvatar, useUser } from "@/lib/api/user";
import { useAuth } from "@/lib/auth/auth-context";
import { isGoogleConfigured, useGoogleSignIn } from "@/lib/auth/google";
import { monthOf } from "@/lib/group-settings";
import { notificationsLabel } from "@/lib/profile";
import { usePushPermission } from "@/lib/push/hooks";
import { toastError, toastSuccess } from "@/lib/toast";
import { usePullToRefresh } from "@/lib/use-pull-to-refresh";

export function UserSettingsScreen() {
  const { data: user, error, isLoadingError, isPending, isRefetching, refetch } = useUser();
  const pull = usePullToRefresh(refetch);

  return (
    <Screen {...pull}>
      {isPending ? (
        <ProfileSkeleton />
      ) : isLoadingError ? (
        <ErrorCard
          title="Couldn’t load your profile"
          error={error}
          onRetry={refetch}
          isRetrying={isRefetching}
        />
      ) : (
        <Profile user={user!} />
      )}
    </Screen>
  );
}

function Profile({ user }: { user: UserDTO }) {
  const router = useRouter();
  const { signOut } = useAuth();
  const logOut = useLogOut();
  const deleteUser = useDeleteUser();
  const push = usePushPermission();

  const askDelete = () =>
    Alert.alert(
      "Delete your account?",
      "You’ll be removed from your groups. Groups with only you in them are deleted. This can’t be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          // Not `mutate` with a callback: that one is dropped if you leave the page meanwhile.
          onPress: () =>
            void deleteUser.mutateAsync().then(
              () => signOut().then(() => toastSuccess("Your account is deleted")),
              () => {} // The message about it is shown for every action.
            ),
        },
      ]
    );

  return (
    <>
      <NameCard user={user} />
      {user.googleConnected ? null : <OnlyHereCard />}

      <RowGroup>
        <Row
          label="Notifications"
          value={push.state ? notificationsLabel(user.notificationPrefs, push.state === "on") : undefined}
          arrow
          onPress={() => router.push("/settings/notifications")}
        />
        {user.googleConnected ? <Row label="Google" value="Connected" /> : null}
      </RowGroup>

      <RowGroup>
        <Row label="Show the intro again" arrow onPress={() => router.push("/welcome")} />
        <Row label="Help" arrow onPress={() => router.push("/help")} />
        <Row label="Report a problem" arrow onPress={() => void reportProblem()} />
      </RowGroup>

      <RowGroup>
        <Row label="Log out" onPress={logOut} />
        <Row
          label={deleteUser.isPending ? "Deleting your account" : "Delete account"}
          destructive
          onPress={deleteUser.isPending ? undefined : askDelete}
        />
      </RowGroup>

      <View className="flex-row justify-center gap-3">
        <Button variant="link" size="sm" onPress={() => void openLegalPage("/terms")}>
          <Text className="font-normal text-subtle-foreground">Terms</Text>
        </Button>
        <Button variant="link" size="sm" onPress={() => void openLegalPage("/privacy")}>
          <Text className="font-normal text-subtle-foreground">Privacy</Text>
        </Button>
      </View>
    </>
  );
}

function NameCard({ user }: { user: UserDTO }) {
  const uploadAvatar = useUploadAvatar();
  const removeAvatar = useUpdateUser();
  const isSaving = uploadAvatar.isPending || removeAvatar.isPending;
  const photoMenu = {
    label: "Change photo",
    disabled: isSaving,
    onPick: uploadAvatar.mutate,
    onRemove: user.avatarUrl ? () => removeAvatar.mutate({ avatar: null }) : undefined,
  };

  return (
    <Card className="pl-6 pt-6">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          {user.username.length > 9 ? (
            <Text variant="title" numberOfLines={2}>
              {user.username}
            </Text>
          ) : (
            <Text variant="headline" numberOfLines={1} adjustsFontSizeToFit>
              {user.username}
            </Text>
          )}
          <Text className="mt-1 text-muted-foreground">Here since {monthOf(user.createdAt)}</Text>
        </View>
        <AvatarMenu {...photoMenu}>
          <UserAvatar
            id={user._id}
            name={user.username}
            avatarUrl={user.avatarUrl}
            size={88}
          />
          {isSaving ? (
            <View className="absolute inset-0 items-center justify-center rounded-full bg-black/40">
              <ActivityIndicator color="#fff" />
            </View>
          ) : null}
        </AvatarMenu>
      </View>
      <AvatarMenu {...photoMenu} className="mt-3 self-start">
        <View className="min-h-11 justify-center rounded-full bg-control px-5 py-2">
          <Text className="font-semibold">Change photo</Text>
        </View>
      </AvatarMenu>
    </Card>
  );
}

/** For accounts without Google: the ID on this phone is the only way back in. */
function OnlyHereCard() {
  const { deviceId, linkGoogle } = useAuth();
  const { promptForIdToken, ready } = useGoogleSignIn();
  const [isConnecting, setIsConnecting] = useState(false);

  const connect = async () => {
    setIsConnecting(true);
    try {
      const idToken = await promptForIdToken();
      if (idToken) {
        await linkGoogle(idToken);
        toastSuccess("Google is connected");
      }
    } catch (error) {
      toastError("Couldn’t connect Google", getErrorMessage(error));
    } finally {
      setIsConnecting(false);
    }
  };

  return (
    <Card tone="active" className="pt-[22px]">
      <Text variant="question" className="px-1">
        Your account is only on this phone
      </Text>
      <Text className="mb-[18px] mt-2 px-1 text-muted-foreground">
        Connect Google or save your ID, so you can get back in on a new one.
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {isGoogleConfigured ? (
          <Button
            size="lg"
            className="grow-[3] px-4"
            disabled={!ready || isConnecting}
            onPress={() => void connect()}
          >
            <Text>{isConnecting ? "Connecting" : "Connect Google"}</Text>
          </Button>
        ) : null}
        {deviceId ? (
          <Button
            size="lg"
            variant="secondary"
            className="grow-[2] px-4"
            onPress={() => void copyId(deviceId)}
          >
            <Text>Copy ID</Text>
          </Button>
        ) : null}
      </View>
    </Card>
  );
}

function ProfileSkeleton() {
  return (
    <View className="gap-2.5" accessible accessibilityLabel="Loading">
      <Card className="flex-row justify-between pl-6 pt-6">
        <View>
          <Skeleton className="mt-1.5 h-9 w-[140px]" />
          <Skeleton className="mt-3 h-4 w-[180px]" />
          <Skeleton className="mt-4 h-11 w-[150px] rounded-full" />
        </View>
        <Skeleton className="size-[88px] rounded-full" />
      </Card>
      <Skeleton className="h-[109px] rounded-[28px]" />
      <Skeleton className="h-[164px] rounded-[28px]" />
      <Skeleton className="h-[109px] rounded-[28px]" />
    </View>
  );
}
