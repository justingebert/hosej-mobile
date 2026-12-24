import { semantics } from "@expo/ui/jetpack-compose/modifiers";

/** What a screen reader calls a native control, and its value where the system's own says too little. */
export const nativeLabel = (label: string, value?: string) => [
  // Compose has nothing here for the value alone.
  semantics({ contentDescription: value ? `${label}, ${value}` : label }),
];
