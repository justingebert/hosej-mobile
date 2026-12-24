import { useState } from "react";

/**
 * For `Screen`: the spinner only shows for a reload that someone pulled for, not
 * when the page reloads by itself, which would push the content down.
 */
export function usePullToRefresh(refetch: () => Promise<unknown>) {
  const [refreshing, setRefreshing] = useState(false);

  return {
    refreshing,
    onRefresh: async () => {
      setRefreshing(true);
      await refetch();
      setRefreshing(false);
    },
  };
}
