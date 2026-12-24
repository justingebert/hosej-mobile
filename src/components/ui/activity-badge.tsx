import { View } from "react-native";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

/** The number of new things, on the corner of a card. */
export function ActivityBadge({ count, className }: { count: number; className?: string }) {
  return (
    <View
      pointerEvents="none"
      accessible
      accessibilityLabel={`${count} new`}
      className={cn(
        "min-h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5",
        className
      )}
    >
      <Text variant="caption" className="font-semibold text-primary-foreground">
        {count > 99 ? "99+" : count}
      </Text>
    </View>
  );
}
