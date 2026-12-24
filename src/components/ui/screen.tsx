import { forwardRef, type ReactNode } from "react";
import { Platform, RefreshControl, ScrollView, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type ScreenProps = {
  children: ReactNode;
  /** Pass to enable pull-to-refresh. Wire to a query's `refetch`. */
  onRefresh?: () => void;
  /** Wire to a query's `isRefetching`. */
  refreshing?: boolean;
  /** iOS: inset + scroll so a focused input stays above the keyboard. */
  avoidKeyboard?: boolean;
  /**
   * The content ends exactly above the tab bar or home indicator, so `grow` and
   * `mt-auto` inside can fill the page without making it scroll.
   */
  fill?: boolean;
  contentContainerClassName?: string;
};

/**
 * Standard scrollable screen container: themed background, safe-area aware
 * content insets, and optional pull-to-refresh. Use this instead of hand-rolling
 * a ScrollView + RefreshControl in every screen.
 */
export const Screen = forwardRef<ScrollViewInstance, ScreenProps>(function Screen(
  {
    children,
    onRefresh,
    refreshing = false,
    avoidKeyboard = false,
    fill = false,
    contentContainerClassName,
  },
  ref
) {
  const { bottom } = useSafeAreaInsets();
  // iOS adds the space for the home indicator by itself. A page with its own
  // padding has a `BottomBar` below it that does.
  const addsBottomSpace = Platform.OS === "android" && !contentContainerClassName;

  return (
    <ScrollView
      ref={ref}
      className="flex-1 bg-background"
      contentContainerClassName={contentContainerClassName ?? "grow gap-2.5 px-5 pb-5 pt-3.5"}
      contentContainerStyle={
        fill
          ? { paddingBottom: bottom + 10 }
          : addsBottomSpace
            ? { paddingBottom: bottom + 20 }
            : undefined
      }
      contentInsetAdjustmentBehavior={fill ? "never" : "automatic"}
      automaticallyAdjustKeyboardInsets={avoidKeyboard}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colorsClassName="accent-muted-foreground"
            tintColorClassName="accent-muted-foreground"
          />
        ) : undefined
      }
    >
      {children}
    </ScrollView>
  );
});
