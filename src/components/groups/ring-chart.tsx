import { useState } from "react";
import { useWindowDimensions, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useCSSVariable } from "uniwind";
import { Card } from "@/components/ui/card";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Text } from "@/components/ui/text";
import { formatCount, type RingPart } from "@/lib/group-stats";
import { haptics } from "@/lib/haptics";
import { RING_SIZE, ringPaths } from "@/lib/ring-path";

const COLORS = Array.from({ length: 10 }, (_, index) => `--color-chart-${index + 1}`);

/** A ring of separate pieces with its legend. Tap either for one part's share. */
export function RingChart({
  title,
  totalLabel,
  parts,
}: {
  title: string;
  /** Below the total in the middle. */
  totalLabel: string;
  /** At most ten, biggest first. */
  parts: RingPart[];
}) {
  const colors = useCSSVariable(COLORS) as string[];
  const { fontScale } = useWindowDimensions();
  const [picked, setPicked] = useState<number | null>(null);

  const total = parts.reduce((sum, { value }) => sum + value, 0);
  const shareOf = ({ value }: RingPart) => {
    const percent = Math.round((value / total) * 100);
    return percent === 0 ? "<1%" : `${percent}%`;
  };
  const pick = (index: number) => setPicked(picked === index ? null : index);
  // A reload can leave fewer parts than before.
  const part = picked === null ? undefined : parts[picked];

  return (
    <Card className="px-[18px] pb-3.5 pt-5">
      <Text variant="heading" className="mx-1.5 mb-4">
        {title}
      </Text>

      <View className="mb-3.5 self-center" style={{ width: RING_SIZE, height: RING_SIZE }}>
        {/* The legend below says the same to a screen reader. */}
        <Svg
          width={RING_SIZE}
          height={RING_SIZE}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {ringPaths(parts.map(({ value }) => value)).map((path, index) => (
            <Path
              key={index}
              d={path}
              fill={colors[index]}
              opacity={part && picked !== index ? 0.22 : 1}
              onPress={() => {
                haptics.selection();
                pick(index);
              }}
            />
          ))}
        </Svg>
        <View
          pointerEvents="none"
          className="absolute inset-10 items-center justify-center"
          accessible
        >
          <Text
            className="text-[48px] font-bold leading-[50px] tracking-[-1.9px]"
            maxFontSizeMultiplier={1.1}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {part ? shareOf(part) : formatCount(total)}
          </Text>
          <Text
            className="text-center text-muted-foreground"
            maxFontSizeMultiplier={1.3}
            numberOfLines={2}
          >
            {part ? part.label : totalLabel}
          </Text>
        </View>
      </View>

      <View className="flex-row flex-wrap">
        {parts.map((item, index) => (
          <HapticPressable
            key={index}
            onPress={() => pick(index)}
            role="button"
            accessibilityLabel={`${item.label}, ${formatCount(item.value)}, ${shareOf(item)}`}
            accessibilityState={{ selected: picked === index }}
            className="min-h-11 flex-row items-center gap-[9px] px-1.5"
            style={{
              width: fontScale > 1.3 ? "100%" : "50%",
              opacity: part && picked !== index ? 0.55 : 1,
            }}
          >
            <View className="size-3 rounded-[4px]" style={{ backgroundColor: colors[index] }} />
            <Text className="flex-1" numberOfLines={1}>
              {item.label}
            </Text>
            <Text className="font-semibold" style={{ fontVariant: ["tabular-nums"] }}>
              {formatCount(item.value)}
            </Text>
          </HapticPressable>
        ))}
      </View>
    </Card>
  );
}
