import { X } from "lucide-react-native";
import type { ReactNode } from "react";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { Text, TextClassContext } from "@/components/ui/text";
import { cn } from "@/lib/utils";

/** A round choice, on or off. With `removable`: something that is on, tap to take it away. */
export function Chip({
  label,
  selected = false,
  removable = false,
  size = "default",
  left,
  onPress,
}: {
  label: string;
  selected?: boolean;
  removable?: boolean;
  /** Small when several have to fit in one line, which they then fill. */
  size?: "default" | "small";
  /** A face (size 34) in front of the label. */
  left?: ReactNode;
  onPress: () => void;
}) {
  return (
    <TextClassContext.Provider value={selected ? "text-primary-foreground" : undefined}>
      <HapticPressable
        role="button"
        accessibilityLabel={removable ? `Remove ${label}` : label}
        accessibilityState={removable ? undefined : { selected }}
        onPress={onPress}
        className={cn(
          "min-h-11 max-w-full flex-row items-center gap-2 rounded-full",
          size === "small" ? "grow justify-center px-2" : "px-[18px]",
          selected ? "bg-primary" : "bg-card active:bg-control",
          left != null && "pl-[5px]",
          removable && "pr-3"
        )}
      >
        {left}
        <Text className={cn("shrink font-semibold", size === "small" && "text-[15px]")} numberOfLines={1}>
          {label}
        </Text>
        {removable ? <Icon as={X} size={16} strokeWidth={2.4} /> : null}
      </HapticPressable>
    </TextClassContext.Provider>
  );
}
