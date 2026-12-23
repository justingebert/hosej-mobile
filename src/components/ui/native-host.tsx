import { Host } from "@expo/ui";
import type { ComponentProps } from "react";

export type NativeHostProps = ComponentProps<typeof Host>;

/** The bridge every SwiftUI / Compose control sits in. iOS keeps the system look. */
export function NativeHost(props: NativeHostProps) {
  // SwiftUI would otherwise shift the control away from the keyboard and the
  // home indicator on its own, although React Native already placed it.
  return <Host ignoreSafeArea="all" {...props} />;
}
