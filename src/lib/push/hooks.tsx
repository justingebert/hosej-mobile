import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useFocusEffect } from "expo-router";
import { useAuth } from "@/lib/auth/auth-context";
import {
  addResponseListener,
  addTokenRotationListener,
  enablePush,
  getColdStartTarget,
  getPermissionState,
  routeToPushTarget,
  setupForegroundHandler,
  syncPushRegistration,
  type PushTarget,
} from "./push";

/** `ask`: nobody was asked yet. `blocked`: only the phone's settings can change it. */
export type PushPermission = "on" | "ask" | "blocked";

/**
 * Mounted once under AuthProvider: installs the foreground handler + listeners
 * (once) and re-registers the push token whenever the user is authed (launch,
 * login, account switch). Never prompts for permission: that's `usePushPermission`.
 */
function usePushBridge() {
  const { status, needsNameSetup } = useAuth();
  // App launched by a notification tap. Held in state (not routed immediately):
  // it resolves while auth is still "loading", when RootNavigator renders no
  // Stack yet — routing then would be dropped.
  const [coldStartTarget, setColdStartTarget] = useState<PushTarget | null>(null);

  useEffect(() => {
    setupForegroundHandler();
    const tokenSub = addTokenRotationListener();
    const responseSub = addResponseListener();
    void getColdStartTarget().then(setColdStartTarget);
    return () => {
      tokenSub.remove();
      responseSub.remove();
    };
  }, []);

  useEffect(() => {
    if (!coldStartTarget) return;
    if (status === "unauthed") {
      // No session to open the group with — drop it so it can't fire after a
      // later login as a stale navigation.
      setColdStartTarget(null);
      return;
    }
    if (status !== "authed" || needsNameSetup) return;
    setColdStartTarget(null);
    routeToPushTarget(coldStartTarget);
  }, [coldStartTarget, status, needsNameSetup]);

  useEffect(() => {
    if (status === "authed") void syncPushRegistration();
  }, [status]);
}

export function PushBridge() {
  usePushBridge();
  return null;
}

/**
 * Whether the phone lets notifications through. Looks again whenever you come
 * back to the page or the app, because only the phone's settings can undo a no.
 */
export function usePushPermission() {
  const [state, setState] = useState<PushPermission | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const known = useRef<PushPermission | null>(null);
  const refused = useRef(false);

  const refresh = useCallback(async () => {
    const { granted, canAskAgain } = await getPermissionState();
    // After a no here, Android would allow one more try. The settings always work.
    const next = granted ? "on" : canAskAgain && !refused.current ? "ask" : "blocked";
    // Allowed in the phone's settings just now: the server doesn't know this phone yet.
    if (next === "on" && known.current && known.current !== "on") void syncPushRegistration();
    known.current = next;
    setState(next);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refresh();
      const subscription = AppState.addEventListener("change", (appState) => {
        if (appState === "active") void refresh();
      });
      return () => subscription.remove();
    }, [refresh])
  );

  /** The phone's question. Once it is allowed, a failure only means that the next start registers. */
  const ask = async () => {
    setIsAsking(true);
    try {
      refused.current = (await enablePush()) === "denied";
    } catch (error) {
      console.warn("[push] enable failed", error);
    }
    await refresh();
    setIsAsking(false);
  };

  return { state, isAsking, ask };
}
