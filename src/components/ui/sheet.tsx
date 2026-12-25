import { BottomSheetModal, type BottomSheetMethods } from "@expo/ui/community/bottom-sheet";
import { forwardRef, useImperativeHandle, useMemo, useRef, type ReactNode } from "react";
import { View } from "react-native";
import { ScopedVariables, useCSSVariable } from "uniwind";
import { cn } from "@/lib/utils";

const FULL_HEIGHT = ["100%"];

export type SheetHandle = { present: () => void; dismiss: () => void };

type SheetProps = {
  children: ReactNode;
  /** Extra classes on the padded content container (e.g. a tighter `gap-3`). */
  className?: string;
  /** Fixed content height, for sheets with something scrollable inside. */
  height?: number;
  /** As tall as the system lets a sheet be. Takes precedence over `height`. */
  fullHeight?: boolean;
  /** Fires once the sheet is gone, however it was closed. */
  onDismiss?: () => void;
};

/**
 * The one bottom sheet of the app: the system's own, so grabber, backdrop,
 * swipe, Android's back button and the keyboard are the system's job.
 * It is as tall as its content unless told otherwise. Content is plain React
 * Native: use the normal `ScrollView` and `TextInput` inside.
 */
export const Sheet = forwardRef<SheetHandle, SheetProps>(function Sheet(
  { children, className, height, fullHeight, onDismiss },
  ref
) {
  const sheetRef = useRef<BottomSheetMethods>(null);
  // A step lighter than the page in dark mode, or the sheet melts into the backdrop.
  // So are the cards and fields in it.
  const [background, inset, control] = useCSSVariable([
    "--color-popover",
    "--color-inset",
    "--color-control",
  ]) as string[];
  const backgroundStyle = useMemo(() => ({ backgroundColor: background }), [background]);
  const colors = useMemo(
    () => ({
      "--color-surface": background,
      "--color-card": inset,
      "--color-secondary": control,
    }),
    [background, control, inset]
  );

  useImperativeHandle(
    ref,
    () => ({
      present: () => sheetRef.current?.present(),
      dismiss: () => sheetRef.current?.dismiss(),
    }),
    []
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      snapPoints={fullHeight ? FULL_HEIGHT : undefined}
      enablePanDownToClose
      backgroundStyle={backgroundStyle}
      onDismiss={onDismiss}
    >
      <View
        // No safe-area padding: the system keeps the content clear of the edges.
        className={cn("gap-4 px-5 pb-3 pt-3", fullHeight && "flex-1", className)}
        style={{ height: fullHeight ? undefined : height }}
      >
        <ScopedVariables variables={colors}>{children}</ScopedVariables>
      </View>
    </BottomSheetModal>
  );
});
