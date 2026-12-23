import { MenuView, type MenuAction } from "@expo/ui/community/menu";
import { useState, type ReactNode } from "react";
import { StyleSheet, View, type ViewProps } from "react-native";

export type MenuItem = {
  label: string;
  /** SF Symbol, iOS only: Material menus are fine without icons. */
  icon?: MenuAction["image"];
  destructive?: boolean;
  onPress: () => void;
};

/**
 * Opens the system's menu when its child is tapped. The menu is an invisible
 * layer over the child, so the child can be anything, including a `Button`; it
 * only has to look tappable, its own `onPress` never fires.
 */
export function Menu({
  label,
  items,
  disabled,
  children,
  ...props
}: ViewProps & {
  /** What a screen reader calls the menu. */
  label: string;
  items: MenuItem[];
  disabled?: boolean;
  children: ReactNode;
}) {
  // Android sizes the menu to its trigger, so "fill the parent" would be 0 x 0.
  const [size, setSize] = useState({ width: 0, height: 0 });

  return (
    // One element for a screen reader; activating it taps the menu in its middle.
    <View
      {...props}
      onLayout={({ nativeEvent: { layout } }) =>
        setSize({ width: layout.width, height: layout.height })
      }
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View pointerEvents="none">{children}</View>
      {disabled || size.width === 0 ? null : (
        <MenuView
          style={StyleSheet.absoluteFill}
          actions={items.map(({ label, icon, destructive }) => ({
            title: label,
            image: icon,
            attributes: { destructive },
          }))}
          onPressAction={({ nativeEvent }) =>
            items.find((item) => item.label === nativeEvent.event)?.onPress()
          }
        >
          <View style={size} />
        </MenuView>
      )}
    </View>
  );
}
