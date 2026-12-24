import { useFocusEffect } from "expo-router";
import { Image } from "expo-image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InviteCard } from "@/components/auth/invite-card";
import { OldAccountSheet } from "@/components/auth/old-account-sheet";
import { openLegalPage } from "@/components/help/contact";
import { copyId } from "@/components/settings/log-out";
import { BottomBar } from "@/components/ui/bottom-bar";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/ui/screen";
import type { SheetHandle } from "@/components/ui/sheet";
import { Text } from "@/components/ui/text";
import { ApiError, getErrorMessage } from "@/lib/api/client";
import { useInvitePreview } from "@/lib/api/groups";
import { useAuth } from "@/lib/auth/auth-context";
import { useGoogleSignIn } from "@/lib/auth/google";
import {
  clearPendingInvite,
  getDeviceId,
  getPendingInvite,
  setDeviceId,
} from "@/lib/auth/session";
import { oldAccountProblem } from "@/lib/profile";

const googleLogo = require("../../../assets/images/google-g.png");

type Action = "google" | "register" | "restore";

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { registerDevice, loginWithDeviceId, loginWithGoogle } = useAuth();
  const { promptForIdToken, ready } = useGoogleSignIn();
  const oldAccount = useRef<SheetHandle>(null);

  const [busy, setBusy] = useState<Action | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  // An invite link stores its code and comes here, also while this page is open.
  const [code, setCode] = useState(getPendingInvite);
  useFocusEffect(useCallback(() => setCode((now) => getPendingInvite() ?? now), []));
  const invite = useInvitePreview(code ?? "");
  const isInviteGone = invite.error instanceof ApiError && invite.error.status === 404;
  // The group is joined after signing in. Not with a link that no longer works.
  useEffect(() => {
    if (isInviteGone && getPendingInvite() === code) clearPendingInvite();
  }, [code, isInviteGone]);

  // Someone signed out against their will, by a session that ended, still has their ID here.
  const [storedId, setStoredId] = useState(getDeviceId);

  const run = async (action: Action, signIn: () => Promise<void>) => {
    setProblem(null);
    setBusy(action);
    try {
      await signIn();
      // The navigator goes on by itself.
    } catch (error) {
      setProblem(
        action === "google"
          ? getErrorMessage(error)
          : oldAccountProblem(
              error instanceof ApiError ? error.status : undefined,
              getErrorMessage(error)
            )
      );
    } finally {
      setBusy(null);
    }
  };

  const restore = (deviceId: string) =>
    run("restore", async () => {
      try {
        await loginWithDeviceId(deviceId);
      } catch (error) {
        // The account is gone, so is the reason to keep its ID.
        if (error instanceof ApiError && error.status === 404) {
          await setDeviceId(null);
          setStoredId(null);
        }
        throw error;
      }
    });

  const continueWithGoogle = () =>
    run("google", async () => {
      const idToken = await promptForIdToken();
      if (idToken) await loginWithGoogle(idToken);
    });
  const startWithoutGoogle = () => run("register", registerDevice);

  /** Any other way in replaces the stored ID, and with it the way back. */
  const keepStoredId = (goOn: () => void, onCancel?: () => void) => {
    if (!storedId) {
      goOn();
      return;
    }
    Alert.alert(
      "Save your ID first",
      "There’s still an account on this phone. Its ID is the only way back into it.",
      [
        { text: "Copy ID and go on", onPress: () => void copyId(storedId).then(goOn) },
        { text: "Go on without it", style: "destructive", onPress: goOn },
        { text: "Cancel", style: "cancel", onPress: onCancel },
      ]
    );
  };

  const openOldAccount = (deviceId: string) => {
    if (deviceId === storedId) return loginWithDeviceId(deviceId);
    return new Promise<void>((resolve, reject) =>
      keepStoredId(() => void loginWithDeviceId(deviceId).then(resolve, reject), resolve)
    );
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <Screen contentContainerClassName="grow px-5 pb-2 pt-5">
        {code && !invite.isLoadingError ? (
          <InviteCard group={invite.data} />
        ) : (
          <View className="mt-auto px-1 pb-2">
            <Text
              role="heading"
              className="text-[104px] font-bold leading-[104px] tracking-[-6.2px]"
              maxFontSizeMultiplier={1}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              HoseJ
            </Text>
            <Text variant="heading" role="none" className="mt-3 font-semibold">
              {"A new question for your friends, every\u00a0day."}
            </Text>
          </View>
        )}
      </Screen>

      <BottomBar>
        {isInviteGone ? (
          <Text className="px-1 pb-4 text-subtle-foreground">
            This invite link doesn’t work anymore. Ask your friends for a new one.
          </Text>
        ) : invite.isLoadingError ? (
          <Text className="px-1 pb-4 text-subtle-foreground">
            Your invite couldn’t load. You’ll join the group once you’re signed in.
          </Text>
        ) : null}
        {problem ? (
          <Text accessibilityLiveRegion="polite" className="px-1 pb-4 text-destructive">
            {problem}
          </Text>
        ) : null}

        <View className="gap-2">
          {storedId ? (
            <Button size="lg" disabled={busy !== null} onPress={() => void restore(storedId)}>
              <Text>{busy === "restore" ? "Getting you back in" : "Back into your account"}</Text>
            </Button>
          ) : null}
          <Button
            size="lg"
            variant={storedId ? "secondary" : "default"}
            disabled={busy !== null || !ready}
            onPress={() => keepStoredId(() => void continueWithGoogle())}
          >
            <Image source={googleLogo} style={{ width: 20, height: 20 }} contentFit="contain" />
            <Text>{busy === "google" ? "Signing in" : "Continue with Google"}</Text>
          </Button>
          <Button
            size="lg"
            variant="secondary"
            disabled={busy !== null}
            onPress={() => keepStoredId(() => void startWithoutGoogle())}
          >
            <Text>{busy === "register" ? "Starting" : "Start without Google"}</Text>
          </Button>
        </View>

        <Button
          variant="ghost"
          className="mt-1"
          disabled={busy !== null}
          onPress={() => oldAccount.current?.present()}
        >
          <Text className="font-normal text-subtle-foreground">Get back into an old account</Text>
        </Button>
        <Text variant="caption" className="mt-1.5 text-center leading-[18px]">
          By continuing you agree to our{" "}
          <Text
            variant="caption"
            role="link"
            className="underline"
            onPress={() => void openLegalPage("/terms")}
          >
            Terms
          </Text>{" "}
          and{" "}
          <Text
            variant="caption"
            role="link"
            className="underline"
            onPress={() => void openLegalPage("/privacy")}
          >
            Privacy Policy
          </Text>
          .
        </Text>
      </BottomBar>

      <OldAccountSheet ref={oldAccount} onSubmit={openOldAccount} />
    </View>
  );
}
