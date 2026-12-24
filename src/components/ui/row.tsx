import { ChevronRight } from "lucide-react-native";
import { Children, isValidElement, type ReactNode } from "react";
import { useWindowDimensions, View } from "react-native";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Icon } from "@/components/ui/icon";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

/** A grey card of `Row`s with lines between them. */
export function RowGroup({
  title,
  children,
  className,
}: {
  /** Above the card. */
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const rows = Children.toArray(children).filter(isValidElement);

  return (
    <View className="gap-2">
      {title ? (
        <Text role="heading" className="font-semibold">
          {title}
        </Text>
      ) : null}
      <View
        className={cn("overflow-hidden rounded-[28px] bg-card", className)}
        style={{ borderCurve: "continuous" }}
      >
        {rows.map((row, index) => (
          <View key={row.key ?? index}>
            {index > 0 ? <View className="mx-5 h-px bg-fill" /> : null}
            {row}
          </View>
        ))}
      </View>
    </View>
  );
}

type RowProps = {
  /** Leave it out to use the row as a free slot. */
  label?: string;
  description?: string;
  /** In front of the label: a face. */
  left?: ReactNode;
  /** The current value, grey on the right. */
  value?: string;
  /** Tapping opens another page or a sheet. */
  arrow?: boolean;
  /** Red: leave, delete, remove. */
  destructive?: boolean;
  onPress?: () => void;
  /** A control on the right, such as a `Switch`. */
  children?: ReactNode;
  className?: string;
};

export function Row({
  label,
  description,
  left,
  value,
  arrow = false,
  destructive = false,
  onPress,
  children,
  className,
}: RowProps) {
  // With large text there is no room for both next to each other.
  const isValueBelow = useWindowDimensions().fontScale > 1.4 && !!label;

  const content = (
    <>
      {left}
      {label || description ? (
        <View className="flex-1 gap-0.5">
          {label ? (
            <Text className={cn("font-semibold", destructive && "text-destructive")}>{label}</Text>
          ) : null}
          {description ? (
            <Text variant="secondary" className="text-muted-foreground">
              {description}
            </Text>
          ) : null}
          {value && isValueBelow ? <Text className="text-muted-foreground">{value}</Text> : null}
        </View>
      ) : null}
      {value && !isValueBelow ? (
        <Text className="max-w-[60%] shrink text-right text-muted-foreground">{value}</Text>
      ) : null}
      {children}
      {arrow ? (
        <Icon
          as={ChevronRight}
          size={16}
          strokeWidth={2.4}
          className="-ml-1.5 text-muted-foreground"
        />
      ) : null}
    </>
  );
  const layout = cn("min-h-[54px] flex-row items-center justify-between gap-3 px-5 py-2", className);

  return onPress ? (
    <HapticPressable
      role="button"
      accessibilityLabel={[label, description, value].filter(Boolean).join(", ")}
      onPress={onPress}
      className={cn(layout, "active:bg-control")}
    >
      {content}
    </HapticPressable>
  ) : (
    <View className={layout}>{content}</View>
  );
}
