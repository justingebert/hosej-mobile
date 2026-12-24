import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { Text } from "@/components/ui/text";
import type { QuestionResultDTO } from "@/lib/api/types/question";
import { ratingOf } from "@/lib/question-state";
import { cn } from "@/lib/utils";

/** The average, and how often each number was given. Yours is black. */
export function RatingChart({
  results,
  userId,
  animate,
}: {
  results: QuestionResultDTO[];
  userId: string;
  animate: boolean;
}) {
  const { average, mine, columns } = ratingOf(results, userId);
  const given = columns
    .filter(({ percent }) => percent > 0)
    .map(({ number, percent }) => `${number}: ${percent} percent`)
    .join(", ");

  return (
    <View className="gap-[18px]">
      <View accessible className="mt-1.5 flex-row flex-wrap items-baseline gap-x-2.5">
        <Text
          className="text-[76px] font-bold leading-[80px] tracking-[-3.4px]"
          maxFontSizeMultiplier={1.3}
        >
          {average}
        </Text>
        <Text className="text-subtle-foreground">
          on average{mine ? `, you said ${mine}` : ""}
        </Text>
      </View>

      <View
        accessible
        role="img"
        accessibilityLabel={`Votes per number. ${given}`}
        className="flex-row items-end gap-[5px]"
      >
        {columns.map(({ number, percent, height, mine: own }) => (
          <View key={number} className="flex-1 items-center gap-[5px]">
            {percent > 0 ? (
              <Text
                // "100%" is wider than its column.
                className="-mx-2 text-[13px] leading-[16px]"
                style={{ fontVariant: ["tabular-nums"] }}
                maxFontSizeMultiplier={1.1}
                numberOfLines={1}
              >
                {percent}%
              </Text>
            ) : null}
            <Column height={Math.max(4, height * 120)} empty={height === 0} own={own} animate={animate} />
            <Text
              variant="secondary"
              className={cn(own && "font-bold text-foreground")}
              maxFontSizeMultiplier={1.3}
            >
              {number}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Column({
  height,
  empty,
  own,
  animate,
}: {
  height: number;
  empty: boolean;
  own: boolean;
  animate: boolean;
}) {
  const current = useSharedValue(animate ? 4 : height);
  useEffect(() => {
    // Jumps to the end by itself when the phone asks for less motion.
    current.value = withTiming(height, { duration: 600, easing: Easing.out(Easing.cubic) });
  }, [current, height]);
  const style = useAnimatedStyle(() => ({ height: current.value }));

  return (
    <Animated.View style={[{ width: "100%" }, style]}>
      <View
        className={cn(
          "flex-1",
          empty ? "rounded-[2px] bg-control" : "rounded-lg",
          !empty && (own ? "bg-primary" : "bg-muted-foreground/35")
        )}
      />
    </Animated.View>
  );
}
