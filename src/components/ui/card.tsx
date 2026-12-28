import { useMemo, type ReactNode } from "react";
import { View, type ViewProps } from "react-native";
import { ScopedTheme, ScopedVariables, useCSSVariable, useUniwind } from "uniwind";
import { HapticPressable } from "@/components/ui/haptic-pressable";
import { cn } from "@/lib/utils";

type CardProps = ViewProps & {
  /** Active is the black card, white in dark mode: something here needs you. */
  tone?: "plain" | "active";
  /** Section: one part of a page, such as the results or the chat. */
  size?: "main" | "small" | "section";
  /** Makes the whole card tappable. */
  onPress?: () => void;
};

const SIZES = {
  main: "rounded-[32px] p-5 pt-[26px]",
  small: "rounded-[28px] px-[18px] pb-4 pt-[18px]",
  section: "rounded-[28px] p-3.5 pt-4",
};

/**
 * Text, buttons, rings and faces inside pick up the right colours by
 * themselves: an active card is the opposite of the theme, so its content is too.
 * On a plain card, what is a card itself (bars, fields, bubbles) turns grey.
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

/** Only the colours, for something that looks like a card but isn't one. */
function CardColors({ active = false, children }: { active?: boolean; children: ReactNode }) {
  const { theme } = useUniwind();
  const [
    card,
    inset,
    control,
    activeCard,
    foreground,
    activeForeground,
    muted,
    activeMuted,
    activeControl,
  ] = useCSSVariable([
    "--color-card",
    "--color-inset",
    "--color-control",
    "--color-active",
    "--color-foreground",
    "--color-active-foreground",
    "--color-muted-foreground",
    "--color-active-muted",
    "--color-active-control",
  ]) as string[];

  const variables = useMemo(
    () => ({
      "--color-surface": active ? activeCard : card,
      "--color-foreground": active ? activeForeground : foreground,
      "--color-muted-foreground": active ? activeMuted : muted,
      "--color-subtle-foreground": active ? activeMuted : muted,
      "--color-secondary": active ? activeControl : control,
      ...(active ? {} : { "--color-card": inset }),
    }),
    [
      active,
      activeCard,
      activeControl,
      activeForeground,
      activeMuted,
      card,
      control,
      foreground,
      inset,
      muted,
    ]
  );

  const content = <ScopedVariables variables={variables}>{children}</ScopedVariables>;
  if (!active) return content;
  return <ScopedTheme theme={theme === "dark" ? "light" : "dark"}>{content}</ScopedTheme>;
}

export { Card, CardColors };
