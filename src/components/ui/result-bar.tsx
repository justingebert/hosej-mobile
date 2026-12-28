import { useEffect, type ReactNode } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useCSSVariable } from "uniwind";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type ResultBarProps = {
  label: string;
  /** 0 to 100, whole numbers. */
  percent: number;
  /** A small second line, for pairings. */
  detail?: string;
  /** In front of the label: a face or a picture. */
  left?: ReactNode;
  /** Has the most votes: bold. In a tie, all of them. */
  leading?: boolean;
  /** Fills up once when it appears, right after voting. */
  animate?: boolean;
  onPress?: () => void;
};

/** The filled part of a row, behind everything else in it. */
export function ResultFill({ percent, animate }: { percent: number; animate: boolean }) {
  const backgroundColor = useCSSVariable("--color-fill") as string;
  const width = useSharedValue(animate ? 0 : percent);
  useEffect(() => {
    // Jumps to the end by itself when the phone asks for less motion.
    width.value = withTiming(percent, { duration: 600, easing: Easing.out(Easing.cubic) });
  }, [percent, width]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${width.value}%` }));

  return (
    // Its own layer: a width in percent would leave out the row's padding.
    <View className="absolute inset-0">
      <Animated.View style={[{ flex: 1, backgroundColor }, fillStyle]} />
    </View>
  );
}

/** One answer with its share of the votes as the filled part of the row. */
export function ResultBar({
  label,
  percent,
  detail,
  left,
  leading = false,
  animate = false,
  onPress,
}: ResultBarProps) {
  const weight = leading ? "font-bold" : "font-medium";

  const row = (
    <>
      <ResultFill percent={percent} animate={animate} />
      {left}
      <View className="flex-1">
        <Text className={weight}>{label}</Text>
        {detail ? <Text variant="secondary" className="text-muted-foreground">{detail}</Text> : null}
      </View>
      <Text className={weight} style={{ fontVariant: ["tabular-nums"] }}>
        {percent}%
      </Text>
    </>
  );

  const shared = {
    accessible: true,
    accessibilityLabel: [label, detail, `${percent} percent`].filter(Boolean).join(", "),
    className: cn(
      "min-h-[60px] flex-row items-center gap-3 overflow-hidden rounded-[20px] bg-card px-[18px] py-[11px]",
      left != null && "pl-3",
      onPress && "active:opacity-80"
    ),
    style: { borderCurve: "continuous" } as const,
  };

  return onPress ? (
    <HapticPressable role="button" onPress={onPress} {...shared}>
      {row}
    </HapticPressable>
  ) : (
    <View {...shared}>{row}</View>
  );
}
