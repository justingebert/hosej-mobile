import { accessibilityLabel } from "@expo/ui/swift-ui/modifiers";

/** What a screen reader calls a native control. */
export const nativeLabel = (label: string) => [accessibilityLabel(label)];
