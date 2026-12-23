import { SafeAreaProvider } from "react-native-safe-area-context";
import { HelpScreen } from "@/components/help/help-screen";

// A native modal is its own window, so it needs its own safe-area insets.
export default function HelpRoute() {
  return (
    <SafeAreaProvider>
      <HelpScreen />
    </SafeAreaProvider>
  );
}
