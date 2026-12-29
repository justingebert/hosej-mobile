import { NativeTabs } from "expo-router/native-tabs";
import { Platform } from "react-native";
import { SafeAreaInsetsContext, useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

export default function GroupTabsLayout() {
  const [card, foreground, muted, control] = useCSSVariable([
    "--color-card",
    "--color-foreground",
    "--color-muted-foreground",
    "--color-control",
  ]) as string[];

  const insets = useSafeAreaInsets();
  // For pages with `Screen fill`: they leave room for the bar themselves. iOS would add
  // it a second time, and a page that fits would still scroll.
  const ownInsets = { disableAutomaticContentInsets: Platform.OS === "ios" };

  const tabs = (
    <NativeTabs
      tintColor={foreground}
      labelVisibilityMode="labeled"
      // Android only, where the bar would otherwise take the wallpaper's colours.
      // iOS keeps its glass.
      {...(Platform.OS === "android" && {
        backgroundColor: card,
        indicatorColor: control,
        rippleColor: control,
        iconColor: { default: muted, selected: foreground },
        labelStyle: { default: { color: muted }, selected: { color: foreground } },
      })}
    >
      <NativeTabs.Trigger name="dashboard" {...ownInsets}>
        <NativeTabs.Trigger.Icon
          sf={{ default: "house", selected: "house.fill" }}
          md="home"
        />
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="history">
        <NativeTabs.Trigger.Icon sf="clock" md="history" />
        <NativeTabs.Trigger.Label>History</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="create" {...ownInsets}>
        <NativeTabs.Trigger.Icon sf="plus.circle" md="add_circle" />
        <NativeTabs.Trigger.Label>Create</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="stats" {...ownInsets}>
        <NativeTabs.Trigger.Icon sf="chart.bar" md="bar_chart" />
        <NativeTabs.Trigger.Label>Stats</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="settings">
        <NativeTabs.Trigger.Icon sf="gearshape" md="settings" />
        <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );

  // Android's tab bar already covers the space at the bottom, the pages above it
  // must not add it again. iOS counts its floating bar in the inset by itself.
  return Platform.OS === "android" ? (
    <SafeAreaInsetsContext.Provider value={{ ...insets, bottom: 0 }}>
      {tabs}
    </SafeAreaInsetsContext.Provider>
  ) : (
    tabs
  );
}
