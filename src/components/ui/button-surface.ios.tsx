import { Button, Rectangle } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  buttonBorderShape,
  buttonStyle,
  disabled as disabledModifier,
  foregroundStyle,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { Platform, StyleSheet } from "react-native";
import { useCSSVariable } from "uniwind";
import { DESTRUCTIVE_FILL } from "./button-colors";
import type { ButtonSurfaceProps } from "./button-surface";
import { NativeHost } from "./native-host";

// Liquid Glass arrived with iOS 26. On older phones the glass styles would draw
// no background at all, so those get the classic filled and tinted buttons.
const HAS_GLASS = Number.parseInt(String(Platform.Version), 10) >= 26;
const PROMINENT = HAS_GLASS ? "glassProminent" : "borderedProminent";

const STYLES = {
  default: PROMINENT,
  destructive: PROMINENT,
  outline: HAS_GLASS ? "glass" : "bordered",
  // Not glass: next to the main button it would stand out just as much.
  secondary: "borderedProminent",
} as const;

/** The SwiftUI button that fills a `Button` behind its label. */
export function ButtonSurface({ variant, label, disabled, onPress }: ButtonSurfaceProps) {
  const [primary, secondary] = useCSSVariable(["--color-primary", "--color-secondary"]) as string[];
  const color = {
    default: primary,
    destructive: DESTRUCTIVE_FILL,
    outline: undefined,
    secondary,
  }[variant];

  return (
    <NativeHost style={StyleSheet.absoluteFill}>
      <Button
        onPress={onPress}
        modifiers={[
          buttonStyle(STYLES[variant]),
          buttonBorderShape("capsule"),
          disabledModifier(disabled),
          accessibilityLabel(label),
          ...(color ? [tint(color)] : []),
        ]}
      >
        {/* Stretches the button to the host. The visible label is React Native. */}
        <Rectangle modifiers={[foregroundStyle("#00000000")]} />
      </Button>
    </NativeHost>
  );
}
