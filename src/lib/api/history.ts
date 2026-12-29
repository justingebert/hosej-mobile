import { useInfiniteQuery } from "@tanstack/react-query";
import { apiFetch } from "./client";
import type { HistoryEntryDTO, HistoryKind } from "./types/history";

const PAGE_SIZE = 25;

/** Lists sorted, so that the cache key is stable. */
export type HistoryFilters = {
  search?: string;
  kinds: HistoryKind[];
  /** User ids. With one of them there are only questions: nobody sees who wrote a Rally. */
  writtenBy: string[];
};

export const historyKeys = {
  list: (groupId: string, filters: HistoryFilters) =>
    ["groups", groupId, "history", filters] as const,
};

/** Past questions, finished Rallies and Photobooths, newest first. */
export function useGroupHistory(groupId: string, filters: HistoryFilters) {
  return useInfiniteQuery({
    queryKey: historyKeys.list(groupId, filters),
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String(pageParam),
        // Without it the server leaves them out: older apps can't open one.
        photobooth: "1",
      });
      if (filters.search) params.set("search", filters.search);
      if (filters.kinds.length > 0) params.set("kinds", filters.kinds.join(","));
      if (filters.writtenBy.length > 0) params.set("writtenBy", filters.writtenBy.join(","));
      return apiFetch<{ entries: HistoryEntryDTO[] }>(
        `/api/groups/${groupId}/history/entries?${params.toString()}`
      );
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.entries.length < PAGE_SIZE ? undefined : allPages.length * PAGE_SIZE,
    enabled: !!groupId,
  });
}
