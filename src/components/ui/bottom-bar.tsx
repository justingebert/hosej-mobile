import type { ReactNode } from "react";
import { View } from "react-native";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { cn } from "@/lib/utils";

/**
 * What stays at the bottom of a page: its main button, or the message field.
 * Put it after `Screen`, both in one `flex-1` View. It clears the home
 * indicator, and moves above the keyboard on both phones while the page above
 * gets shorter. Not for tab pages: the tab bar owns the bottom there.
 */
export function BottomBar({
  children,
  line = false,
  className,
}: {
  children: ReactNode;
  /** A thin line on top, when content scrolls behind a field. */
  line?: boolean;
  className?: string;
}) {
  const { bottom } = useSafeAreaInsets();
  const { height } = useReanimatedKeyboardAnimation();
  // `height` goes from 0 to minus the keyboard's height.
  const spaceStyle = useAnimatedStyle(() => ({
    height: Math.max(bottom, 12, 12 - height.value),
  }));

  return (
    <View className={cn("bg-background px-5 pt-3", line && "border-t border-fill", className)}>
      {children}
      <Animated.View style={spaceStyle} />
    </View>
  );
}
