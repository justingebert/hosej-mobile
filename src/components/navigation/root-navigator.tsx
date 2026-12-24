import { useEffect } from "react";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter } from "expo-router";
import { useColorScheme } from "react-native";
import * as SplashScreen from "expo-splash-screen";
import { useJoinByCode } from "@/lib/api/groups";
import { useUser } from "@/lib/api/user";
import { useAuth } from "@/lib/auth/auth-context";
import { clearPendingInvite, getPendingInvite } from "@/lib/auth/session";
import { ConnectionRequiredScreen } from "@/components/navigation/connection-required-screen";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { useHeaderOptions } from "@/components/ui/header";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/ui/user-avatar";

export function RootNavigator() {
  const { isRetryingSession, needsNameSetup, retrySession, signOut, status } = useAuth();
  const router = useRouter();
  const join = useJoinByCode();
  const scheme = useColorScheme();
  const headerOptions = useHeaderOptions();
  // The navigator paints its theme background behind screens while they animate;
  // without this it is always light and flashes white in dark mode.
  const { backgroundColor } = headerOptions.headerStyle;
  const baseTheme = scheme === "dark" ? DarkTheme : DefaultTheme;
  const navigationTheme = {
    ...baseTheme,
    colors: { ...baseTheme.colors, background: backgroundColor },
  };

  useEffect(() => {
    if (status !== "loading") SplashScreen.hideAsync().catch(() => {});
  }, [status]);

  useEffect(() => {
    if (status === "authed" && needsNameSetup) router.replace("/setup-name");
  }, [needsNameSetup, router, status]);

  useEffect(() => {
    if (status !== "authed" || needsNameSetup) return;
    const pending = getPendingInvite();
    if (!pending) return;
    clearPendingInvite();
    join.mutate(pending);
    router.replace("/");
  }, [status, needsNameSetup, join, router]);

  if (status === "loading") return null;

  if (status === "offline") {
    return (
      <ConnectionRequiredScreen
        isRetrying={isRetryingSession}
        onRetry={() => void retrySession()}
        onSignOut={() => void signOut()}
      />
    );
  }

  // Screens are declared inline: expo-router's <Stack> only recognises literal
  // <Stack.Screen> / <Stack.Protected> children, so the authed group must NOT be
  // wrapped in a custom component (that silently drops the guard).
  return (
    <ThemeProvider value={navigationTheme}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor } }}>
        <Stack.Protected guard={status === "authed"}>
          <Stack.Screen
            name="setup-name"
            options={{ ...headerOptions, title: "Profile", headerBackVisible: false }}
          />
          <Stack.Screen
            name="index"
            options={{
              ...headerOptions,
              title: "",
              headerBackVisible: false,
              headerRight: () => <ProfileButton />,
              // iOS: the face itself, without the glass around other header buttons.
              unstable_headerRightItems: () => [
                { type: "custom", element: <ProfileButton />, hidesSharedBackground: true },
              ],
            }}
          />
          <Stack.Screen name="settings/index" options={{ ...headerOptions, title: "Profile" }} />
          <Stack.Screen
            name="settings/notifications"
            options={{ ...headerOptions, title: "Notifications" }}
          />
          <Stack.Screen name="help" options={{ ...headerOptions, title: "Help" }} />
          <Stack.Screen
            name="welcome"
            options={{ presentation: "fullScreenModal", gestureEnabled: false }}
          />
          <Stack.Screen name="groups/create" options={{ ...headerOptions, title: "" }} />
          <Stack.Screen name="groups/join" options={{ ...headerOptions, title: "" }} />
          <Stack.Screen name="groups/[groupId]" />
          {/* Hidden: every shared part on one page. Behind the guard, because signed
              out the router would start here instead of on login. */}
          <Stack.Screen name="kit" options={{ ...headerOptions, title: "Building blocks" }} />
        </Stack.Protected>
        <Stack.Protected guard={status !== "authed"}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        {/* Available signed-in or out: the invite deep link must open for new users. */}
        <Stack.Screen name="join/[code]" options={{ title: "Invite" }} />
      </Stack>
    </ThemeProvider>
  );
}

function ProfileButton() {
  const { data: user } = useUser();
  const router = useRouter();

  return (
    <HapticPressable
      role="button"
      accessibilityLabel="Your profile"
      onPress={() => router.push("/settings")}
      className="size-11 items-center justify-center active:opacity-70"
    >
      {user ? (
        <UserAvatar id={user._id} name={user.username} avatarUrl={user.avatarUrl} size={36} />
      ) : (
        <Skeleton className="size-9 rounded-full" />
      )}
    </HapticPressable>
  );
}
