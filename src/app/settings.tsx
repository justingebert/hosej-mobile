import { SafeAreaProvider } from "react-native-safe-area-context";
import { UserSettingsScreen } from "@/components/settings/user-settings-screen";

// A native modal is its own window, so it needs its own safe-area insets.
export default function SettingsRoute() {
  return (
    <SafeAreaProvider>
      <UserSettingsScreen />
    </SafeAreaProvider>
  );
}
