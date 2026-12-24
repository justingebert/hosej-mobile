import { View } from "react-native";
import { Text } from "@/components/ui/text";

/** What a notification looks like when it arrives. */
export function NotificationPreview({ title, body }: { title: string; body: string }) {
  return (
    <View
      accessible
      className="flex-row items-center gap-3 rounded-[24px] bg-background px-4 py-3.5 dark:bg-control"
      style={{
        borderCurve: "continuous",
        boxShadow: "0 0 0 1px rgba(0,0,0,0.05), 0 4px 14px rgba(0,0,0,0.08)",
      }}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className="size-10 items-center justify-center rounded-[10px] bg-primary"
        style={{ borderCurve: "continuous" }}
      >
        <Text className="text-[20px] font-bold text-primary-foreground" maxFontSizeMultiplier={1}>
          H
        </Text>
      </View>
      <View className="flex-1">
        <Text variant="secondary" className="font-semibold text-foreground">
          {title}
        </Text>
        <Text variant="secondary" className="text-foreground">
          {body}
        </Text>
      </View>
    </View>
  );
}
