import { View } from "react-native";
import { useCSSVariable } from "uniwind";
import { RadialProgress } from "@/components/ui/radial-progress";

/** The small ring: red up to 30, orange up to 60, green above. Fills when it appears. */
export function ProgressRing({
  value,
  label,
  size = 44,
}: {
  /** 0 to 100. */
  value: number;
  /** Read out, because the ring shows no number: "7 of 10 answered". */
  label: string;
  size?: number;
}) {
  const [low, mid, high, track] = useCSSVariable([
    "--color-ring-low",
    "--color-ring-mid",
    "--color-ring-high",
    "--color-track",
  ]) as string[];

  return (
    <View accessible role="img" accessibilityLabel={label}>
      <RadialProgress
        value={value}
        color={value < 30 ? low : value < 60 ? mid : high}
        trackColor={track}
        size={size}
        strokeWidth={(size * 7) / 44}
      />
    </View>
  );
}
