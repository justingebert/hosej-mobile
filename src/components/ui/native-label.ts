import { semantics } from "@expo/ui/jetpack-compose/modifiers";

/** What a screen reader calls a native control. */
export const nativeLabel = (label: string) => [semantics({ contentDescription: label })];
