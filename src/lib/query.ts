import { focusManager, MutationCache, QueryClient } from "@tanstack/react-query";
import { AppState } from "react-native";
import { getErrorMessage } from "@/lib/api/client";
import { haptics } from "@/lib/haptics";
import { flyPoints, lastPress, type Spot } from "@/lib/points";
import { toastError } from "@/lib/toast";

type MutationMeta = {
  /** What the server gives for it. They fly from the button to the trophy. */
  points?: number;
  errorToastTitle?: string;
  errorToastMessage?: string;
  suppressErrorToast?: boolean;
};

function getMutationMeta(meta: unknown): MutationMeta {
  if (!meta || typeof meta !== "object") return {};
  return meta as MutationMeta;
}

// Coming back to the app reloads what is on screen, once it is older than
// `staleTime`. Without this, yesterday's Home is still there in the morning.
focusManager.setEventListener((setFocused) => {
  const subscription = AppState.addEventListener("change", (state) =>
    setFocused(state === "active")
  );
  return () => subscription.remove();
});

// Sending a photo takes a while, and you may have pressed another button since.
const startedAt = new WeakMap<object, Spot | null>();

export const queryClient: QueryClient = new QueryClient({
  mutationCache: new MutationCache({
    onMutate: (_variables, mutation) => {
      if (getMutationMeta(mutation.options.meta).points) startedAt.set(mutation, lastPress());
    },
    onSuccess: (_data, _variables, _context, mutation) => {
      const { points } = getMutationMeta(mutation.options.meta);
      if (!points) return;
      flyPoints(points, startedAt.get(mutation) ?? null);
      // The leaderboard, one tap away now, reads the points from the group.
      void queryClient.invalidateQueries({
        predicate: ({ queryKey }) => queryKey[0] === "groups" && queryKey.length === 2,
      });
    },
    onError: (error, _variables, _context, mutation) => {
      const meta = getMutationMeta(mutation.options.meta);

      if (meta.suppressErrorToast) return;

      haptics.error();
      toastError(
        meta.errorToastTitle ?? "Action failed",
        meta.errorToastMessage ?? getErrorMessage(error)
      );
    },
  }),
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});
