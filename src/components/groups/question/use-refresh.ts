import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { groupKeys } from "@/lib/api/groups";

/**
 * Pull to refresh for everything on the page: the question, its results, the
 * chat and the people. The spinner belongs to the pull only, so a reload in the
 * background doesn't push the answers down while you pick one.
 */
export function useRefresh(groupId: string) {
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    // Every key of the group starts with this one.
    await queryClient.invalidateQueries({ queryKey: groupKeys.detail(groupId) });
    setRefreshing(false);
  };

  return { refreshing, refresh };
}
