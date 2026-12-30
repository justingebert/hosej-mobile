import { Trophy } from "lucide-react-native";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { AccessibilityInfo, Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  makeMutable,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";
import { HeaderButton } from "@/components/ui/header";
import { Text } from "@/components/ui/text";
import { haptics } from "@/lib/haptics";
import { currentFlight, endFlight, subscribeToFlight, type Flight } from "@/lib/points";

const POP_MS = 380;
const FLY_MS = 540;
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const EASE_IN_OUT = Easing.bezier(0.5, 0, 0.25, 1);

/** 0: still, 1: as big as it gets. One for all trophies: they sit in the same place on every page. */
const bump = makeMutable(0);

/** The way to the leaderboard, in the header. Points land here. */
export function HeaderTrophy({ onPress }: { onPress: () => void }) {
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + 0.35 * bump.get() }, { rotate: `${-10 * bump.get()}deg` }],
  }));

  return (
    <Animated.View style={style}>
      <HeaderButton icon={Trophy} label="Leaderboard" onPress={onPress} />
    </Animated.View>
  );
}

/** Above every page: the points you just got, on their way to the trophy. */
export function PointsFlight() {
  const flight = useSyncExternalStore(subscribeToFlight, currentFlight);
  return flight ? <Points key={flight.id} {...flight} /> : null;
}

function Points({ id, points, from }: Flight) {
  const still = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const start = {
    x: Math.min(Math.max(from?.x ?? width / 2, 40), width - 40),
    y: from?.y ?? height - 80,
  };
  // The middle of the first button from the right, in the system's header.
  const headerMiddle = Platform.OS === "ios" ? 22 : 28;
  const way = { x: width - 38 - start.x, y: top + headerMiddle - start.y };

  const shown = useSharedValue(0);
  const popped = useSharedValue(0);
  const flown = useSharedValue(0);

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    AccessibilityInfo.announceForAccessibility(`You got ${points} ${points === 1 ? "point" : "points"}`);
    const end = () => endFlight(id);

    if (still) {
      const fade = { duration: 200, reduceMotion: ReduceMotion.Never };
      popped.set(1);
      shown.set(
        withSequence(
          withTiming(1, fade),
          withDelay(1000, withTiming(0, fade, () => scheduleOnRN(end)), ReduceMotion.Never)
        )
      );
      return;
    }

    shown.set(
      withSequence(
        withTiming(1, { duration: 120 }),
        withDelay(POP_MS + FLY_MS - 180, withTiming(0, { duration: 140 }, () => scheduleOnRN(end)))
      )
    );
    popped.set(withSpring(1, { duration: POP_MS, dampingRatio: 0.45 }));
    flown.set(withDelay(POP_MS, withTiming(1, { duration: FLY_MS, easing: EASE_IN_OUT })));
    bump.set(
      withDelay(
        POP_MS + FLY_MS - 80,
        withSequence(
          withTiming(1, { duration: 130, easing: EASE_OUT }, () => scheduleOnRN(haptics.light)),
          withSpring(0, { duration: 500, dampingRatio: 0.35 })
        )
      )
    );
  }, [flown, id, points, popped, shown, still]);

  const style = useAnimatedStyle(() => {
    const go = flown.get();
    return {
      opacity: shown.get(),
      transform: [
        // Up first, then over to the side: a curve, not a straight line.
        { translateX: way.x * go * go },
        { translateY: way.y * go - 14 * popped.get() * (1 - go) },
        { scale: (0.5 + 0.5 * popped.get()) * (1 - 0.5 * go) },
      ],
    };
  });

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <Animated.View
        className="absolute h-10 w-16 items-center justify-center"
        style={[{ left: start.x - 32, top: start.y - 20 }, style]}
      >
        <View className="h-10 min-w-[50px] items-center justify-center rounded-full bg-badge px-3">
          <Text
            className="text-[18px] font-bold leading-[22px] text-badge-foreground"
            maxFontSizeMultiplier={1.2}
          >
            +{points}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}
