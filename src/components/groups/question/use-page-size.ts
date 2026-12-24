import { useWindowDimensions } from "react-native";

/** Width of the page between its edges, and how large the phone's text is. */
export function usePageSize() {
  const { width, height, fontScale } = useWindowDimensions();
  return { width: width - 40, height, fontScale };
}
