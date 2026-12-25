import { View } from "react-native";
import { Text } from "@/components/ui/text";

/**
 * How much is new, on the top right corner of a card. Goes after the card, both in
 * one View: inside an active card it would get the dark colours. Not read out, so
 * the card's own label has to say it.
 */
export function CountBadge({ count }: { count: number }) {
  if (count === 0) return null;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      // The edge in the page's colour cuts it out of the card.
      className="absolute -right-2 -top-2 rounded-full bg-background p-[3px]"
    >
      <View className="h-[30px] min-w-[30px] items-center justify-center rounded-full bg-badge px-2">
        <Text
          className="text-[16px] font-bold leading-[20px] text-badge-foreground"
          style={{ fontVariant: ["tabular-nums"] }}
          maxFontSizeMultiplier={1.2}
        >
          {count > 99 ? "99+" : count}
        </Text>
      </View>
    </View>
  );
}
