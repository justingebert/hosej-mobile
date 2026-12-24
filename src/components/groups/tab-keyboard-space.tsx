import { Platform } from "react-native";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { initialWindowMetrics, useSafeAreaInsets } from "react-native-safe-area-context";

// Android's tab bar lies below the page, so the keyboard covers that first: the
// height Material gives it, and the gesture bar.
const TAB_BAR =
  Platform.OS === "android" ? 80 + (initialWindowMetrics?.insets.bottom ?? 0) : 0;

/** Last thing on a tab page: the page ends above the tab bar, or above the keyboard. */
export function TabKeyboardSpace() {
  const { bottom } = useSafeAreaInsets();
  const { height } = useReanimatedKeyboardAnimation();
  // `height` goes from 0 to minus the keyboard's height.
  const style = useAnimatedStyle(() => ({ height: Math.max(bottom, -height.value - TAB_BAR) }));

  return <Animated.View style={style} />;
}
