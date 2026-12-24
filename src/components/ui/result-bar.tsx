import { Check } from "lucide-react-native";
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
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

// One look per kind of question. Lists of people and pairings use "long".
const SIZES = {
  two: {
    row: "min-h-[132px] rounded-[28px] px-6 py-4 gap-2.5",
    text: "text-[28px] leading-[34px] tracking-[-0.6px]",
    percent: "text-[38px] leading-[46px] tracking-[-1.3px]",
  },
  short: {
    row: "min-h-[68px] rounded-[20px] px-[18px] py-[11px] gap-3",
    text: "text-[20px] leading-[28px]",
    percent: "text-[20px] leading-[28px]",
  },
  long: { row: "min-h-14 rounded-[20px] px-[18px] py-[11px] gap-3", text: "", percent: "" },
  many: { row: "min-h-12 rounded-2xl px-[18px] py-[9px] gap-3", text: "", percent: "" },
};

type ResultBarProps = {
  label: string;
  /** 0 to 100, whole numbers. */
  percent: number;
  /** A small second line, for pairings. */
  detail?: string;
  /** In front of the label: a face or a picture. */
  left?: ReactNode;
  size: keyof typeof SIZES;
  /** Your own answer: gets the check mark. */
  mine?: boolean;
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
  size,
  mine = false,
  leading = false,
  animate = false,
  onPress,
}: ResultBarProps) {
  const styles = SIZES[size];
  const big = size === "two";
  const weight = leading || big ? "font-bold" : "font-medium";
  const maxGrowth = big ? 1.3 : 2;
  const check = mine ? <Icon as={Check} size={18} strokeWidth={2.8} /> : null;

  const row = (
    <>
      <ResultFill percent={percent} animate={animate} />
      {left}
      <View className={cn("flex-1", big && "flex-row items-center gap-2.5")}>
        <Text
          className={cn("shrink", styles.text, weight)}
          maxFontSizeMultiplier={maxGrowth}
        >
          {label}
        </Text>
        {detail ? <Text variant="secondary" className="text-muted-foreground">{detail}</Text> : null}
        {big ? check : null}
      </View>
      {big ? null : check}
      <Text
        className={cn(styles.percent, weight)}
        style={{ fontVariant: ["tabular-nums"] }}
        maxFontSizeMultiplier={maxGrowth}
      >
        {percent}%
      </Text>
    </>
  );

  const shared = {
    accessible: true,
    accessibilityLabel: [label, detail, `${percent} percent`, mine && "your answer"]
      .filter(Boolean)
      .join(", "),
    className: cn(
      "flex-row items-center overflow-hidden bg-card",
      styles.row,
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
