import type { ReactNode } from "react";
import { View } from "react-native";
import { Card } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import { formatCount } from "@/lib/group-stats";

/** One huge number on a card. */
export function BigNumberCard({ value, label }: { value: number; label: string }) {
  return (
    <Card className="px-6 pb-[22px] pt-6">
      <View accessible accessibilityLabel={`${formatCount(value)} ${label}`}>
        <Text
          className="text-[96px] font-bold leading-[96px] tracking-[-5px]"
          maxFontSizeMultiplier={1.1}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatCount(value)}
        </Text>
        <Text variant="heading" role="none" className="mt-1.5 font-semibold">
          {label}
        </Text>
      </View>
    </Card>
  );
}

/** Next to each other in a `NumberCards`. */
export function NumberCard({ value, label }: { value: number; label: string }) {
  return (
    <Card size="small" className="flex-1 px-5 pb-[18px]">
      <View accessible accessibilityLabel={`${formatCount(value)} ${label}`}>
        <Text
          className="text-[38px] font-bold leading-[44px] tracking-[-1.3px]"
          maxFontSizeMultiplier={1.3}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatCount(value)}
        </Text>
        {/* Half a screen wide: with larger text "messages" would break inside the word. */}
        <Text className="text-muted-foreground" maxFontSizeMultiplier={1.5}>
          {label}
        </Text>
      </View>
    </Card>
  );
}

export function NumberCards({ children }: { children: ReactNode }) {
  return <View className="flex-row gap-2.5">{children}</View>;
}
