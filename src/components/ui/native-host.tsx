import { Host } from "@expo/ui";
import type { ComponentProps } from "react";
import { useUniwind } from "uniwind";

export type NativeHostProps = ComponentProps<typeof Host>;

/** The bridge every SwiftUI / Compose control sits in. iOS keeps the system look. */
export function NativeHost(props: NativeHostProps) {
  // The theme is the one around it: a control on a black card is a dark control.
  const { theme } = useUniwind();
  return (
    // SwiftUI would otherwise shift the control away from the keyboard and the
    // home indicator on its own, although React Native already placed it.
    <Host ignoreSafeArea="all" colorScheme={theme === "dark" ? "dark" : "light"} {...props} />
  );
}
