import { useMemo, type ReactNode } from "react";
import { View, type ViewProps } from "react-native";
import { ScopedTheme, ScopedVariables, useCSSVariable } from "uniwind";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";

type CardProps = ViewProps & {
  /** Active is the black card: something here needs you. Grey is everything else. */
  tone?: "plain" | "active";
  size?: "main" | "small";
  /** Makes the whole card tappable. */
  onPress?: () => void;
};

const SIZES = {
  main: "rounded-[32px] p-5 pt-[26px]",
  small: "rounded-[28px] px-[18px] pb-4 pt-[18px]",
};

/**
 * Text, buttons, rings and faces inside pick up the right colours by
 * themselves: an active card is dark in both themes, so its content is too.
 */
function Card({
  tone = "plain",
  size = "main",
  onPress,
  className,
  style,
  children,
  ...props
}: CardProps) {
  const active = tone === "active";
  const shared = { ...props, style: [{ borderCurve: "continuous" } as const, style] };
  const background = active ? "bg-active" : "bg-card";
  const content = <CardColors active={active}>{children}</CardColors>;

  return onPress ? (
    <HapticPressable
      role="button"
      {...shared}
      onPress={onPress}
      className={cn(
        background,
        SIZES[size],
        active ? "active:opacity-85" : "active:bg-control",
        className
      )}
    >
      {content}
    </HapticPressable>
  ) : (
    <View {...shared} className={cn(background, SIZES[size], className)}>
      {content}
    </View>
  );
}

function CardColors({ active, children }: { active: boolean; children: ReactNode }) {
  const [card, activeCard, foreground, activeForeground, muted, activeMuted] = useCSSVariable([
    "--color-card",
    "--color-active",
    "--color-foreground",
    "--color-active-foreground",
    "--color-muted-foreground",
    "--color-active-muted",
  ]) as string[];

  const variables = useMemo(
    () => ({
      "--color-surface": active ? activeCard : card,
      "--color-foreground": active ? activeForeground : foreground,
      "--color-muted-foreground": active ? activeMuted : muted,
      "--color-subtle-foreground": active ? activeMuted : muted,
    }),
    [active, activeCard, activeForeground, activeMuted, card, foreground, muted]
  );

  const content = <ScopedVariables variables={variables}>{children}</ScopedVariables>;
  return active ? <ScopedTheme theme="dark">{content}</ScopedTheme> : content;
}

// The three below are from before the redesign: only the help page still uses them.

function CardHeader({ className, ...props }: ViewProps) {
  return <View className={cn("gap-1.5", className)} {...props} />;
}

function CardTitle(props: React.ComponentProps<typeof Text>) {
  return <Text variant="heading" {...props} />;
}

function CardContent(props: ViewProps) {
  return <View {...props} />;
}

export { Card, CardContent, CardHeader, CardTitle };
