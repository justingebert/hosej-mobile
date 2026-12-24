import { forwardRef, type ReactNode } from "react";
import { RefreshControl, ScrollView, type ScrollViewInstance } from "react-native";

type ScreenProps = {
  children: ReactNode;
  /** Pass to enable pull-to-refresh. Wire to a query's `refetch`. */
  onRefresh?: () => void;
  /** Wire to a query's `isRefetching`. */
  refreshing?: boolean;
  /** iOS: inset + scroll so a focused input stays above the keyboard. */
  avoidKeyboard?: boolean;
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
    contentContainerClassName = "grow gap-2.5 px-5 pb-5 pt-3.5",
  },
  ref
) {
  return (
    <ScrollView
      ref={ref}
      className="flex-1 bg-background"
      contentContainerClassName={contentContainerClassName}
      contentInsetAdjustmentBehavior="automatic"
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
