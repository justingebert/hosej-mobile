import { useQueryClient } from "@tanstack/react-query";
import { groupKeys } from "@/lib/api/groups";
import { usePullToRefresh } from "@/lib/use-pull-to-refresh";

/** Pull to refresh for everything on the page: the question, its results, the chat and the people. */
export function useRefresh(groupId: string) {
  const queryClient = useQueryClient();
  // Every key of the group starts with this one.
  const { refreshing, onRefresh } = usePullToRefresh(() =>
    queryClient.invalidateQueries({ queryKey: groupKeys.detail(groupId) })
  );

  return { refreshing, refresh: onRefresh };
}
