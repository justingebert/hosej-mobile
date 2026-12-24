import { accessibilityLabel, accessibilityValue } from "@expo/ui/swift-ui/modifiers";

/** What a screen reader calls a native control, and its value where the system's own says too little. */
export const nativeLabel = (label: string, value?: string) => [
  accessibilityLabel(label),
  ...(value ? [accessibilityValue(value)] : []),
];
