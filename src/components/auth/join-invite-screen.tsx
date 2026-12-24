import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InviteCard } from "@/components/auth/invite-card";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ErrorCard } from "@/components/ui/error-card";
import { Screen } from "@/components/ui/screen";
import { Text } from "@/components/ui/text";
import { ApiError } from "@/lib/api/errors";
import { useGroups, useInvitePreview, useJoinByCode } from "@/lib/api/groups";
import { useAuth } from "@/lib/auth/auth-context";
import { setPendingInvite } from "@/lib/auth/session";
import { joinErrorText } from "@/lib/invite";
import { toastInfo } from "@/lib/toast";

/**
 * Where an invite link opens (hosejmobile://join/<code> or
 * https://www.hosej.app/join/<code>), also for people without an account. They go
 * to the sign-in page, which shows the group, and are in it afterwards: see
 * `useFirstStart`.
 */
export function JoinInviteScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const { status, needsNameSetup } = useAuth();
  // Without a name they would join as "New user".
  const first = status === "unauthed" ? "/login" : needsNameSetup ? "/setup-name" : null;

  useEffect(() => {
    if (!first) return;
    if (code) setPendingInvite(code);
    // Back to the page that is already open, not to a second one.
    router.dismissTo(first);
  }, [code, first, router]);

  return first ? null : <Invite code={code ?? ""} />;
}

function Invite({ code }: { code: string }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const preview = useInvitePreview(code);
  const { data } = useGroups();
  const joinGroup = useJoinByCode({ suppressErrorToast: true });
  const [problem, setProblem] = useState<string | null>(null);
  const isGone = preview.error instanceof ApiError && preview.error.status === 404;

  const leave = () => (router.canGoBack() ? router.back() : router.replace("/"));

  const join = () => {
    setProblem(null);
    joinGroup.mutate(code, {
      onSuccess: ({ group }) => {
        // The server lets members in again without a word.
        if (data?.groups.some(({ _id }) => _id === group._id)) {
          toastInfo("You’re already in this group");
        }
        router.dismissTo("/");
        router.push(`/groups/${group._id}/dashboard` as Href);
      },
      onError: (error) =>
        setProblem(
          joinErrorText(error instanceof ApiError ? error.status : undefined, error.message)
        ),
    });
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <Screen contentContainerClassName="grow px-5 pb-2 pt-5">
        {isGone ? (
          <Card className="min-h-[280px] grow">
            <Text variant="title" className="px-1">
              This invite link doesn’t work anymore.
            </Text>
            <Text className="mt-auto px-1 pt-6 text-muted-foreground">
              Ask your friends for a new one.
            </Text>
          </Card>
        ) : preview.isLoadingError ? (
          <ErrorCard
            title="Couldn’t load the invite"
            error={preview.error}
            onRetry={preview.refetch}
            isRetrying={preview.isRefetching}
          />
        ) : (
          <InviteCard group={preview.data} />
        )}
      </Screen>

      <BottomBar className="gap-2">
        {problem ? (
          <Text accessibilityLiveRegion="polite" className="px-1 pb-1 text-destructive">
            {problem}
          </Text>
        ) : null}
        {preview.data && !isGone ? (
          <Button size="lg" disabled={joinGroup.isPending} onPress={join}>
            <Text>{joinGroup.isPending ? "Joining" : "Join"}</Text>
          </Button>
        ) : null}
        <Button size="lg" variant="secondary" onPress={leave}>
          <Text>{isGone ? "OK" : "Not now"}</Text>
        </Button>
      </BottomBar>
    </View>
  );
}
