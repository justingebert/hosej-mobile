import { focusManager, MutationCache, QueryClient } from "@tanstack/react-query";
import { AppState } from "react-native";
import { getErrorMessage } from "@/lib/api/client";
import { haptics } from "@/lib/haptics";
import { toastError } from "@/lib/toast";

type MutationToastMeta = {
  errorToastTitle?: string;
  errorToastMessage?: string;
  suppressErrorToast?: boolean;
};

function getMutationToastMeta(meta: unknown): MutationToastMeta {
  if (!meta || typeof meta !== "object") return {};
  return meta as MutationToastMeta;
}

// Coming back to the app reloads what is on screen, once it is older than
// `staleTime`. Without this, yesterday's Home is still there in the morning.
focusManager.setEventListener((setFocused) => {
  const subscription = AppState.addEventListener("change", (state) =>
    setFocused(state === "active")
  );
  return () => subscription.remove();
});

export const queryClient = new QueryClient({
  mutationCache: new MutationCache({
    onError: (error, _variables, _context, mutation) => {
      const meta = getMutationToastMeta(mutation.options.meta);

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
