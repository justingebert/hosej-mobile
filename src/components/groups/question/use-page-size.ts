import { useWindowDimensions } from "react-native";

/**
 * Width of the page between its edges, and how large the phone's text is.
 * `edges`: what both sides take away together, 60 inside a section card.
 */
export function usePageSize(edges = 40) {
  const { width, height, fontScale } = useWindowDimensions();
  return { width: width - edges, height, fontScale };
}
