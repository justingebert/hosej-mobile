import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

/**
 * Loads again when you come back to a page that stayed alive below another one
 * or in another tab. Not the first time: the queries do that by themselves.
 * `refetch` has to stay the same between renders.
 */
export function useRefetchOnReturn(refetch: () => unknown) {
  const opened = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (opened.current) void refetch();
      opened.current = true;
    }, [refetch])
  );
}
