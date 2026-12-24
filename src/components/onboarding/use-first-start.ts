import { type Href, useRouter } from "expo-router";
import { useEffect, useEffectEvent } from "react";
import { useJoinByCode } from "@/lib/api/groups";
import { useAuth } from "@/lib/auth/auth-context";
import { clearPendingInvite, getPendingInvite } from "@/lib/auth/session";
import { getOnboardingSeen } from "@/lib/onboarding";

/**
 * Once someone is signed in and has a name: first the group they were invited
 * to, then the intro on top of it if this phone hasn't shown it yet.
 */
export function useFirstStart() {
  const { needsNameSetup, status } = useAuth();
  const router = useRouter();
  const joinGroup = useJoinByCode({ suppressErrorToast: true });

  const joinPendingInvite = async () => {
    const code = getPendingInvite();
    if (!code) return;
    clearPendingInvite();
    router.replace("/");
    try {
      const { group } = await joinGroup.mutateAsync(code);
      router.push(`/groups/${group._id}/dashboard` as Href);
    } catch {
      // Its page says what is wrong, or lets them try again.
      router.push(`/join/${code}` as Href);
    }
  };

  const start = useEffectEvent(async () => {
    await joinPendingInvite();
    if (!(await getOnboardingSeen())) router.push("/welcome");
  });

  const isReady = status === "authed" && !needsNameSetup;
  useEffect(() => {
    if (isReady) void start();
  }, [isReady]);
}
