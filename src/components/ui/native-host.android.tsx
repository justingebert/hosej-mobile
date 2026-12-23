import { Host } from "@expo/ui/jetpack-compose";
import { useCSSVariable } from "uniwind";
import type { NativeHostProps } from "./native-host";

/**
 * Material picks its colours from the phone's wallpaper. HoseJ is black and
 * white, so the roles the controls use are replaced with the app's own colours.
 */
export function NativeHost({ matchContents, style, children }: NativeHostProps) {
  const [
    background,
    foreground,
    card,
    primary,
    onPrimary,
    secondary,
    onSecondary,
    muted,
    mutedForeground,
    destructive,
  ] = useCSSVariable([
    "--color-background",
    "--color-foreground",
    "--color-card",
    "--color-primary",
    "--color-primary-foreground",
    "--color-secondary",
    "--color-secondary-foreground",
    "--color-muted",
    "--color-muted-foreground",
    "--color-destructive",
  ]) as `#${string}`[];

  return (
    <Host
      matchContents={matchContents}
      style={style}
      colorOverrides={{
        primary,
        onPrimary,
        secondaryContainer: secondary,
        onSecondaryContainer: onSecondary,
        surface: background,
        onSurface: foreground,
        onSurfaceVariant: mutedForeground,
        surfaceContainerLow: card,
        surfaceContainerHighest: muted,
        outline: mutedForeground,
        error: destructive,
      }}
    >
      {children}
    </Host>
  );
}
